from datetime import UTC, date, datetime, timedelta

import pytest

from telsense_ai.models import (
    Catalog,
    Consent,
    L10n,
    Provider,
    RawBillingRow,
    RawBundle,
    RawUsageRow,
    TelecomPlan,
)


@pytest.fixture
def minimal_catalog() -> Catalog:
    return Catalog(
        plans=[
            TelecomPlan(
                id="PLN-150",
                provider=Provider.self_,
                name=L10n(ar="باقة 150", en="Plan 150"),
                monthly_price_sar=300.0,
                data_allowance_gb=150.0,
                voice_minutes=1000,
                benefits=[],
                is_internal=True,
                valid_from=date(2026, 1, 1),
                valid_to=None,
            )
        ],
        competitor_offers=[],
    )


@pytest.fixture
def minimal_bundle() -> RawBundle:
    start = date(2026, 11, 18)
    return RawBundle(
        customer_id="CUS-000123",
        region="Riyadh",
        city="Riyadh",
        tenure_months=24,
        consent=Consent(sms=True, email=True, app_push=False),
        plan_id="PLN-150",
        subscription_start=date(2024, 12, 21),
        cycle_start_day=21,
        usage=[RawUsageRow(date=start + timedelta(days=i), data_mb=6000) for i in range(20)],
        billing=[
            RawBillingRow(cycle_start=date(2026, 10, 21), cycle_end=date(2026, 11, 20), plan_charge_sar=300)
        ],
        addons=[],
        feedback=[],
    )


@pytest.fixture
def now() -> datetime:
    return datetime(2026, 12, 7, 9, 0, tzinfo=UTC)
