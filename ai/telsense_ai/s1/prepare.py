"""Stage 01 stub: maps a RawBundle to a CustomerProfile. Real validation/extraction arrives in #A1.

Signature is frozen: prepare(bundle, catalog, policy, as_of) -> CustomerProfile.
"""

from __future__ import annotations

import calendar
from datetime import date, timedelta

from ..config import Policy
from ..models import (
    BillingCycle,
    Catalog,
    CustomerProfile,
    DataQuality,
    RawBundle,
    RegionId,
    SubscriptionInfo,
    UsageDay,
)
from ..regions import normalize_region

MB_PER_GB = 1024


def _on_day(year: int, month: int, day: int) -> date:
    """`day` in the given month, clamped to the month's last day (e.g. 31 → 30 Nov)."""
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


def cycle_bounds(cycle_start_day: int, as_of: date) -> tuple[date, date]:
    """Return (cycle_start, renewal_date) of the billing cycle containing `as_of`.

    The cycle starts on `cycle_start_day` (clamped to month length) and renews on the same day of
    the next month; `as_of` satisfies cycle_start <= as_of < renewal_date.
    """
    start = _on_day(as_of.year, as_of.month, cycle_start_day)
    if start > as_of:
        prev = as_of.replace(day=1) - timedelta(days=1)
        start = _on_day(prev.year, prev.month, cycle_start_day)
    nxt = (start.replace(day=1) + timedelta(days=32)).replace(day=1)
    return start, _on_day(nxt.year, nxt.month, cycle_start_day)


def prepare(bundle: RawBundle, catalog: Catalog, policy: Policy, as_of: date) -> CustomerProfile:
    plan = catalog.plan(bundle.plan_id)
    if plan is None:
        raise ValueError(f"unknown plan_id {bundle.plan_id!r} for {bundle.customer_id}")
    cycle_start, renewal = cycle_bounds(bundle.cycle_start_day, as_of)

    usage = sorted(
        (
            UsageDay(
                date=row.date,
                data_gb=row.data_gb if row.data_gb is not None else (row.data_mb or 0.0) / MB_PER_GB,
                voice_minutes=row.voice_minutes,
                sms_count=row.sms_count,
                roaming_data_gb=row.roaming_data_mb / MB_PER_GB,
            )
            for row in bundle.usage
        ),
        key=lambda d: d.date,
    )
    billing = [
        BillingCycle(
            cycle_start=b.cycle_start,
            cycle_end=b.cycle_end,
            plan_charge_sar=b.plan_charge_sar,
            addon_charge_sar=b.addon_charge_sar,
            addons=[a for a in bundle.addons if b.cycle_start <= a.purchased_at <= b.cycle_end],
            total_sar=b.plan_charge_sar + b.addon_charge_sar,
        )
        for b in bundle.billing
    ]
    return CustomerProfile(
        customer_id=bundle.customer_id,
        region_id=normalize_region(bundle.region) or RegionId.riyadh,
        city=bundle.city,
        tenure_months=bundle.tenure_months,
        current_provider=bundle.current_provider,
        previous_provider=bundle.previous_provider,
        ported_in=bundle.ported_in,
        preferred_language=bundle.preferred_language,
        consent=bundle.consent,
        subscription=SubscriptionInfo(
            plan_id=plan.id,
            data_allowance_gb=plan.data_allowance_gb,
            monthly_price_sar=plan.monthly_price_sar,
            cycle_start_day=bundle.cycle_start_day,
            cycle_start=cycle_start,
            renewal_date=renewal,
        ),
        usage_daily=usage,
        billing=billing,
        addons_last_90d=sum(1 for a in bundle.addons if 0 <= (as_of - a.purchased_at).days <= 90),
        feedback_signals=[],
        data_quality=DataQuality(completeness_pct=100, issues=[]),
        is_synthetic=bundle.is_synthetic,
    )
