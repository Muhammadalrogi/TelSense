"""Stage 01: RawBundle → CustomerProfile (normalised units, masked feedback, rule-based signals, quality).

Signature is frozen: prepare(bundle, catalog, policy, as_of) -> CustomerProfile.
"""

from __future__ import annotations

from datetime import date

from ..config import Policy
from ..models import (
    BillingCycle,
    Catalog,
    CustomerProfile,
    FeedbackSignal,
    RawBundle,
    SubscriptionInfo,
    UsageDay,
)
from ..regions import normalize_region
from .extract import extract_signals
from .mask import mask_text
from .normalize import MB_PER_GB, cycle_bounds, to_gb
from .quality import assess_quality

__all__ = ["cycle_bounds", "prepare"]

EXTRACTION_METHOD = "rules-v0"
ADDON_LOOKBACK_DAYS = 90


def prepare(bundle: RawBundle, catalog: Catalog, policy: Policy, as_of: date) -> CustomerProfile:
    region = normalize_region(bundle.region)
    if region is None:
        raise ValueError(f"unknown region {bundle.region!r} for {bundle.customer_id}")
    plan = catalog.plan(bundle.plan_id)
    if plan is None:
        raise ValueError(f"unknown plan_id {bundle.plan_id!r} for {bundle.customer_id}")
    cycle_start, renewal = cycle_bounds(bundle.cycle_start_day, as_of)

    usage = sorted(
        (
            UsageDay(
                date=row.date,
                data_gb=to_gb(row.data_mb, row.data_gb),
                voice_minutes=row.voice_minutes,
                sms_count=row.sms_count,
                roaming_data_gb=round(row.roaming_data_mb / MB_PER_GB, 3),
            )
            for row in bundle.usage
            if row.date < as_of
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
        for b in sorted(bundle.billing, key=lambda b: b.cycle_start)
    ]
    signals = []
    for fb in bundle.feedback:
        masked = mask_text(fb.text)
        needs, sentiment, topics = extract_signals(masked)
        signals.append(
            FeedbackSignal(
                feedback_id=fb.feedback_id,
                type=fb.type,
                text_masked=masked,
                received_at=fb.received_at,
                needs=needs,
                sentiment=sentiment,
                topics=topics,
                extraction_method=EXTRACTION_METHOD,
            )
        )
    return CustomerProfile(
        customer_id=bundle.customer_id,
        region_id=region,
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
        addons_last_90d=sum(
            1 for a in bundle.addons if 0 <= (as_of - a.purchased_at).days <= ADDON_LOOKBACK_DAYS
        ),
        feedback_signals=signals,
        data_quality=assess_quality(bundle, as_of, policy.segmentation.min_history_days),
        is_synthetic=bundle.is_synthetic,
    )
