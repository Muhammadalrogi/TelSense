from datetime import date

from app.tables import (
    AlertRow,
    AnalysisRow,
    AuditLogRow,
    CustomerRow,
    NotificationRow,
    RecommendationRow,
    alert_row_from_model,
    analysis_row_from_model,
    recommendation_row_from_model,
    set_status,
)
from sqlalchemy import inspect, select

EXPECTED_TABLES = {
    "users",
    "plans",
    "competitor_offers",
    "customers",
    "analyses",
    "recommendations",
    "alerts",
    "notifications",
    "pipeline_runs",
    "imports",
    "audit_log",
}


def _customer(cid: str, region: str, segment: str | None) -> CustomerRow:
    return CustomerRow(
        id=cid,
        region_id=region,
        city="x",
        plan_id="PLN-150",
        segment=segment,
        is_synthetic=True,
        raw={"customerId": cid},
        import_id="IMP-SEED0000",
    )


def test_all_tables_created(db_session):
    assert EXPECTED_TABLES <= set(inspect(db_session.get_bind()).get_table_names())


def test_create_all_and_roundtrip(db_session, sample_recommendation):
    row = recommendation_row_from_model(sample_recommendation)
    db_session.add(row)
    db_session.commit()
    db_session.expunge_all()
    got = db_session.get(RecommendationRow, sample_recommendation.id)
    assert got.to_model() == sample_recommendation
    assert (
        got.type == "personalized_addon"
        and got.status == "pending"
        and got.approval_value_sar == 6
    )
    assert (
        got.data["estimatedBusinessImpact"]["isEstimate"] is True
    )  # stored camelCase, like the API


def test_alert_and_analysis_roundtrip(db_session, sample_alert, sample_analysis):
    db_session.add_all(
        [alert_row_from_model(sample_alert), analysis_row_from_model(sample_analysis)]
    )
    db_session.commit()
    db_session.expunge_all()
    alert = db_session.get(AlertRow, sample_alert.id)
    assert (
        alert.to_model() == sample_alert
        and alert.severity == "high"
        and alert.status == "open"
    )
    analysis = db_session.get(AnalysisRow, sample_analysis.id)
    assert (
        analysis.to_model() == sample_analysis
        and analysis.segment == "upgrade_required"
    )


def test_set_status_keeps_json_in_sync(db_session, sample_recommendation):
    row = recommendation_row_from_model(sample_recommendation)
    set_status(row, "approved")
    assert row.status == "approved" and row.data["status"] == "approved"
    assert row.to_model().status == "approved"


def test_set_status_persists_json_change(db_session, sample_alert):
    db_session.add(alert_row_from_model(sample_alert))
    db_session.commit()
    set_status(db_session.get(AlertRow, sample_alert.id), "dismissed")
    db_session.commit()
    db_session.expunge_all()
    assert db_session.get(AlertRow, sample_alert.id).to_model().status == "dismissed"


def test_customer_filters_indexed(db_session):
    db_session.add_all(
        [
            _customer("CUS-000001", "riyadh", "upgrade_required"),
            _customer("CUS-000002", "makkah", "downgrade_opportunity"),
            _customer("CUS-000003", "riyadh", "upgrade_required"),
            _customer("CUS-000004", "eastern", None),
        ]
    )
    db_session.commit()
    ids = db_session.scalars(
        select(CustomerRow.id).where(CustomerRow.segment == "upgrade_required")
    ).all()
    assert sorted(ids) == ["CUS-000001", "CUS-000003"]
    assert {
        i["name"] for i in inspect(db_session.get_bind()).get_indexes("customers")
    } >= {"ix_customers_segment", "ix_customers_region_id"}


def test_defaults_and_timestamps_are_utc(db_session):
    c = _customer("CUS-000009", "riyadh", None)
    n = NotificationRow(
        id="NTF-0000A0B1",
        customer_id="CUS-000009",
        recommendation_id="REC-0000A0B1",
        channel="sms",
        trigger="employee_reviewed",
        language="ar",
        message="...",
        status="pending",
    )
    log = AuditLogRow(
        user_id="USR-0001",
        action="recommendation.approve",
        entity_type="recommendation",
        entity_id="REC-0000A0B1",
        details={},
    )
    db_session.add_all([c, n, log])
    db_session.commit()
    db_session.expunge_all()
    c = db_session.get(CustomerRow, "CUS-000009")
    n = db_session.get(NotificationRow, "NTF-0000A0B1")
    assert (
        c.churn_risk_score == 0
        and c.updated_at.tzinfo is not None
        and c.depletion_date is None
    )
    assert n.is_simulated is True and n.created_at.utcoffset().total_seconds() == 0
    assert db_session.scalars(select(AuditLogRow)).one().id == 1


def test_init_db_creates_tables(app, client):
    from app import db

    assert EXPECTED_TABLES <= set(inspect(db.engine).get_table_names())


def test_date_column_roundtrip(db_session):
    c = _customer("CUS-000010", "riyadh", "upgrade_required")
    c.depletion_date = date(2026, 12, 14)
    db_session.add(c)
    db_session.commit()
    db_session.expunge_all()
    assert db_session.get(CustomerRow, "CUS-000010").depletion_date == date(
        2026, 12, 14
    )
