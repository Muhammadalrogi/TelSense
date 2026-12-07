"""Hand-made synthetic CustomerProfile builders for Stage 02/03 tests (#15, #16).

Plain functions (not fixtures) so A0's ai/tests/conftest.py stays untouched; test modules
wrap them in fixtures. Imported as `from profiles import ...` (pytest puts ai/tests on sys.path).
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from telsense_ai.models import (
    BillingCycle,
    Consent,
    CustomerProfile,
    DataQuality,
    FeedbackSignal,
    FeedbackType,
    Provider,
    RawAddon,
    RegionId,
    SubscriptionInfo,
    UsageDay,
)

AS_OF = date(2026, 12, 7)


def _days(start: date, end_exclusive: date, gb_for):
    out, d = [], start
    while d < end_exclusive:
        out.append(UsageDay(date=d, data_gb=round(gb_for(d), 3), voice_minutes=10, sms_count=1, roaming_data_gb=0.0))
        d += timedelta(days=1)
    return out


def _signal(sentiment, needs=(), topics=(), type_=FeedbackType.complaint):
    return FeedbackSignal(
        feedback_id=None,
        type=type_,
        text_masked="…",
        received_at=datetime(2026, 11, 28, 18, 5, tzinfo=timezone.utc),
        needs=list(needs),
        sentiment=sentiment,
        topics=list(topics),
        extraction_method="rules-v0",
    )


def make_profile(
    *,
    customer_id="CUS-TEST",
    allowance=150.0,
    price=300.0,
    cycle_start_day=21,
    cycle_start=date(2026, 11, 21),
    renewal=date(2026, 12, 21),
    usage=(),
    billing=(),
    feedback=(),
    completeness=96.0,
    tenure=26,
    ported_in=None,
):
    return CustomerProfile(
        customer_id=customer_id,
        region_id=RegionId.riyadh,
        city="Riyadh",
        tenure_months=tenure,
        current_provider=Provider.self_,
        previous_provider=None,
        ported_in=ported_in,
        preferred_language="ar",
        consent=Consent(sms=True, email=False, app_push=True),
        subscription=SubscriptionInfo(
            plan_id=f"PLN-{int(allowance) if allowance else 'UNL'}",
            data_allowance_gb=allowance,
            monthly_price_sar=price,
            cycle_start_day=cycle_start_day,
            cycle_start=cycle_start,
            renewal_date=renewal,
        ),
        usage_daily=list(usage),
        billing=list(billing),
        addons_last_90d=sum(len(b.addons) for b in billing),
        feedback_signals=list(feedback),
        data_quality=DataQuality(completeness_pct=completeness, issues=[]),
        is_synthetic=True,
    )


def _bill(start, end, addons=()):
    ad = [RawAddon(name="10GB", data_gb=10, price_sar=30, purchased_at=start + timedelta(days=20)) for _ in addons]
    charge = 30.0 * len(ad)
    return BillingCycle(
        cycle_start=start, cycle_end=end, plan_charge_sar=300, addon_charge_sar=charge, addons=ad, total_sar=300 + charge
    )


def profile_cus_000123():
    """Spec customer (§16.4–16.6): PLN-150, 97.5 GB used in 16 days, ~6 GB/day, add-ons twice."""
    cycle_start = date(2026, 11, 21)
    prev = _days(date(2026, 9, 21), cycle_start, lambda d: 4.9)
    cur = _days(cycle_start, AS_OF, lambda d: 97.5 / 16)
    billing = [
        _bill(date(2026, 9, 21), date(2026, 10, 21)),
        _bill(date(2026, 10, 21), date(2026, 11, 21), addons=[1]),
        _bill(date(2026, 11, 21), date(2026, 12, 21), addons=[1]),
    ]
    fb = [_signal("negative", needs=["more_data"], topics=["allowance", "addons"])]
    return make_profile(customer_id="CUS-000123", usage=prev + cur, billing=billing, feedback=fb)


def profile_downgrade():
    """PLN-100 used at ~0.67 GB/day for 90 days."""
    start = AS_OF - timedelta(days=90)
    return make_profile(
        customer_id="CUS-DOWN",
        allowance=100.0,
        price=200.0,
        cycle_start_day=1,
        cycle_start=date(2026, 12, 1),
        renewal=date(2027, 1, 1),
        usage=_days(start, AS_OF, lambda d: 0.67),
    )


def profile_unlimited():
    return make_profile(
        customer_id="CUS-UNL", allowance=None, price=400.0, usage=_days(AS_OF - timedelta(days=60), AS_OF, lambda d: 8.0)
    )


def profile_short_history():
    return make_profile(customer_id="CUS-NEW", usage=_days(AS_OF - timedelta(days=12), AS_OF, lambda d: 3.0))


def profile_spike():
    """Baseline 2 GB/day, last 7 days 4 GB/day."""
    spike_from = AS_OF - timedelta(days=7)
    return make_profile(
        customer_id="CUS-SPIKE",
        allowance=200.0,
        usage=_days(AS_OF - timedelta(days=60), AS_OF, lambda d: 4.0 if d >= spike_from else 2.0),
    )


def profile_zero_usage():
    return make_profile(customer_id="CUS-ZERO", usage=_days(AS_OF - timedelta(days=60), AS_OF, lambda d: 0.0))


def profile_happy():
    """Fits the plan (~75%), stable usage, positive feedback."""
    return make_profile(
        customer_id="CUS-HAPPY",
        allowance=100.0,
        price=200.0,
        usage=_days(AS_OF - timedelta(days=90), AS_OF, lambda d: 2.5),
        billing=[_bill(date(2026, 10, 21), date(2026, 11, 21)), _bill(date(2026, 11, 21), date(2026, 12, 21))],
        feedback=[_signal("positive", topics=["service"], type_=FeedbackType.survey)],
    )


def profile_empty():
    """No usage, no billing, no feedback — must not raise."""
    return make_profile(customer_id="CUS-EMPTY", completeness=0.0)
