import pytest
from fastapi.testclient import TestClient


@pytest.fixture(autouse=True)
def _no_live_llm(monkeypatch):
    """Tests never call a real model, even if backend/.env sets LLM_MODE=live (env beats .env)."""
    from app.settings import get_settings

    monkeypatch.setenv("LLM_MODE", "off")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{(tmp_path / 'test.db').as_posix()}")
    monkeypatch.setenv("SEED_ON_BOOT", "false")
    monkeypatch.setenv("AS_OF_DATE", "2026-12-07")
    monkeypatch.setenv("LLM_MODE", "off")
    from app import db
    from app.settings import get_settings

    get_settings.cache_clear()
    db.configure(get_settings().database_url)
    from app.main import create_app

    yield create_app()
    get_settings.cache_clear()


@pytest.fixture
def client(app):
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


# ------------------------------------------------------------ B2: database fixtures
from datetime import UTC, date, datetime

from sqlalchemy import create_engine
from sqlalchemy.orm import Session


@pytest.fixture
def db_session(tmp_path):
    from app import tables  # noqa: F401 — registers the ORM classes on Base
    from app.db import Base

    engine = create_engine(f"sqlite:///{(tmp_path / 'tables.db').as_posix()}")
    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as s:
        yield s
    engine.dispose()


@pytest.fixture
def now() -> datetime:
    return datetime(2026, 12, 7, 9, 0, tzinfo=UTC)


@pytest.fixture
def sample_recommendation(now):
    from telsense_ai.models import (
        Alternative,
        BusinessImpact,
        CustomerBenefit,
        L10n,
        NotificationTrigger,
        PersonalizedOffer,
        Recommendation,
        RecommendationType,
        RecommendedTiming,
    )

    t = L10n(ar="نص", en="text")
    return Recommendation(
        id="REC-0000A0B1",
        customer_id="CUS-000123",
        analysis_id="ANL-0000A0B1",
        type=RecommendationType.personalized_addon,
        offer=PersonalizedOffer(
            id="OFR-0000A0B1",
            customer_id="CUS-000123",
            base_plan_id="PLN-150",
            target_plan_id=None,
            discount_pct=None,
            extra_data_gb=30,
            benefit=t,
            price_sar=30,
            valid_until=date(2026, 12, 21),
        ),
        offer_id="OFR-0000A0B1",
        alternatives=[
            Alternative(
                type=RecommendationType.upgrade_plan,
                offer_id=None,
                summary=t,
                score=0.4,
            )
        ],
        reasons=[t],
        estimated_customer_benefit=CustomerBenefit(
            monthly_saving_sar=None, extra_data_gb=30, description=t
        ),
        estimated_business_impact=BusinessImpact(
            monthly_revenue_delta_sar=30, offer_cost_sar=6, retention_value_note=t
        ),
        recommended_timing=RecommendedTiming(
            action=NotificationTrigger.mid_cycle, send_at=now
        ),
        notification_draft=t,
        score=0.8,
        approval_value_sar=6,
        created_at=now,
    )


@pytest.fixture
def sample_alert(now):
    from telsense_ai.models import Alert, AlertEvidence, AlertSeverity, AlertType, L10n

    return Alert(
        id="ALR-0000A0B1",
        customer_id="CUS-000123",
        type=AlertType.data_depletion_risk,
        severity=AlertSeverity.high,
        reason=L10n(ar="سبب", en="reason"),
        evidence=[
            AlertEvidence(metric="depletionDate", value="2026-12-14", unit="date")
        ],
        created_at=now,
        recommendation_id="REC-0000A0B1",
    )


@pytest.fixture
def sample_analysis(now):
    from telsense_ai.models import CustomerAnalysis, L10n, PlanSuitability, SegmentCode

    t = L10n(ar="نص", en="text")
    return CustomerAnalysis(
        id="ANL-0000A0B1",
        customer_id="CUS-000123",
        run_id="RUN-0000A0B1",
        segment=SegmentCode.upgrade_required,
        forecast=None,
        detected_changes=[],
        plan_suitability=PlanSuitability(fit_ratio=1.2, assessment=t),
        churn_indicators=[],
        churn_risk_score=0.2,
        evidence=[t],
        explanation=t,
        confidence=0.7,
        created_at=now,
    )


# ------------------------------------------------------------ B4: a small parsed import (stands in for A1/C1)
from dataclasses import dataclass, field
from datetime import timedelta


@dataclass
class FakeParsed:
    """Same attributes as telsense_ai.s1.reader.ImportParseResult (#A1)."""

    bundles: list
    catalog: object
    errors: list = field(default_factory=list)
    warnings: list = field(default_factory=list)
    files_received: list = field(
        default_factory=lambda: ["customers.csv", "usage_daily.csv", "plans.csv"]
    )
    rows_total: int = 0
    rows_rejected: int = 0


def _plan(pid: str, gb: float, sar: float):
    from telsense_ai.models import L10n, Provider, TelecomPlan

    return TelecomPlan(
        id=pid,
        provider=Provider.self_,
        name=L10n(ar=f"بيانات {int(gb)}", en=f"Data {int(gb)}"),
        monthly_price_sar=sar,
        data_allowance_gb=gb,
        voice_minutes=None,
        benefits=[],
        is_internal=True,
        valid_from=date(2026, 1, 1),
        valid_to=None,
    )


def make_bundle(
    cid: str, plan_id: str, gb_per_day: float, days: int, region: str = "Riyadh"
):
    from telsense_ai.models import Consent, RawBundle, RawUsageRow

    end = date(2026, 12, 7)
    return RawBundle(
        customer_id=cid,
        region=region,
        city="Riyadh",
        tenure_months=18,
        consent=Consent(sms=True, email=False, app_push=True),
        plan_id=plan_id,
        subscription_start=date(2025, 1, 21),
        cycle_start_day=21,
        usage=[
            RawUsageRow(date=end - timedelta(days=i), data_gb=gb_per_day)
            for i in range(days)
        ],
        billing=[],
        addons=[],
        feedback=[],
    )


def make_parsed(*bundles) -> FakeParsed:
    from telsense_ai.models import Catalog, CompetitorOffer, Provider

    catalog = Catalog(
        plans=[
            _plan("PLN-050", 50, 100),
            _plan("PLN-100", 100, 200),
            _plan("PLN-150", 150, 300),
            _plan("PLN-200", 200, 350),
        ],
        competitor_offers=[
            CompetitorOffer(
                id="OFR-C-0042",
                provider=Provider.mvno_other,
                plan_name="Sample — 120GB",
                monthly_price_sar=75,
                data_allowance_gb=120,
                benefits=[],
                eligibility="new lines",
                valid_until=None,
                source_url="https://example.com/synthetic/OFR-C-0042",
                last_verified_at=datetime(2026, 12, 1, tzinfo=UTC),
            )
        ],
    )
    return FakeParsed(
        bundles=list(bundles),
        catalog=catalog,
        rows_total=sum(len(b.usage) for b in bundles),
    )


@pytest.fixture
def sample_parsed() -> FakeParsed:
    return make_parsed(
        make_bundle("CUS-000123", "PLN-150", 6.0, 60),
        make_bundle("CUS-000245", "PLN-100", 0.67, 90, region="مكة"),
        make_bundle("CUS-000404", "PLN-050", 1.2, 12, region="Eastern Province"),
    )


# ------------------------------------------------------------ B5: auth + seeded API fixtures (reuse in B6–B10)
SAMPLE_IMPORT_DIR = (
    __import__("pathlib").Path(__file__).resolve().parents[2]
    / "docs"
    / "samples"
    / "import"
)


@pytest.fixture
def users(client):
    """Seeded demo users (USR-0001 admin, USR-0002 employee, limit from policy.yaml)."""
    from telsense_ai.config import load_policy

    from app import db
    from app.services.seed import ensure_demo_users

    with db.SessionLocal() as s:
        ensure_demo_users(s, load_policy(None))
        s.commit()


def _login(client, role: str) -> dict:
    token = client.post("/api/auth/demo-login", json={"role": role}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_headers(client, users) -> dict:
    return _login(client, "admin")


@pytest.fixture
def employee_headers(client, users) -> dict:
    return _login(client, "employee")


@pytest.fixture
def seeded_db(client, users):
    """The three C1 sample customers run through the real pipeline (via the API's database).

    CUS-000123 → upgrade_required (with recommendations + alerts), CUS-000245 → downgrade_opportunity,
    CUS-000404 → insufficient_data.
    """
    from telsense_ai.config import load_policy
    from telsense_ai.s1.reader import read_import

    from app import db
    from app.services.orchestrator import (
        finish_import_job,
        run_import,
        start_import_job,
    )
    from app.settings import get_settings

    parsed = read_import(SAMPLE_IMPORT_DIR)
    with db.SessionLocal() as s:
        job = start_import_job(s, parsed, "USR-0001")
        stats = run_import(
            s, parsed, job.id, get_settings().as_of_date, load_policy(None)
        )
        finish_import_job(s, job.id, stats)
    return job.id
