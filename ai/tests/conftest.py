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


# ------------------------------------------------------------ A1: sample import (docs/samples, #C1)
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SAMPLE_DIR = REPO_ROOT / "docs" / "samples" / "import"
SAMPLE_ZIP = REPO_ROOT / "docs" / "samples" / "import-sample.zip"


@pytest.fixture(scope="session")
def sample_import():
    from telsense_ai.s1.reader import read_import

    return read_import(SAMPLE_DIR)


@pytest.fixture
def catalog(sample_import):
    return sample_import.catalog


@pytest.fixture
def sample_bundle_cus_000123(sample_import):
    return next(b for b in sample_import.bundles if b.customer_id == "CUS-000123")


def write_import(
    tmp: Path, overrides: dict[str, str | None] | None = None, *, encoding: str = "utf-8", newline: str = "\n"
) -> Path:
    """Copy the sample CSVs into `tmp`; `overrides` maps file name → new content (None = delete the file)."""
    for src in SAMPLE_DIR.glob("*.csv"):
        (tmp / src.name).write_text(src.read_text(encoding="utf-8"), encoding="utf-8", newline="\n")
    for name, content in (overrides or {}).items():
        path = tmp / name
        if content is None:
            path.unlink(missing_ok=True)
        else:
            path.write_text(content.replace("\n", newline), encoding=encoding, newline="")
    return tmp
