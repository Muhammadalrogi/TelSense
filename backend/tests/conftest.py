import pytest
from fastapi.testclient import TestClient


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
