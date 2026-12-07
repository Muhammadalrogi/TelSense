from datetime import date

from telsense_ai.config import load_policy
from telsense_ai.s1.reader import read_import

from app.services.orchestrator import finish_import_job, run_import, start_import_job
from app.tables import (
    AlertRow,
    AnalysisRow,
    CompetitorOfferRow,
    CustomerRow,
    ImportJobRow,
    PipelineRunRow,
    PlanRow,
    RecommendationRow,
    alert_row_from_model,
)
from tests.conftest import SAMPLE_IMPORT_DIR, make_bundle, make_parsed

AS_OF = date(2026, 12, 7)


def _import(db, parsed):
    job = start_import_job(db, parsed, "test")
    stats = run_import(db, parsed, job.id, AS_OF, load_policy())
    finish_import_job(db, job.id, stats)
    return job.id, stats


def test_run_import_sample(db_session, sample_parsed):
    job_id, stats = _import(db_session, sample_parsed)
    assert (
        stats.customers_imported == 3
        and stats.customers_analyzed == 3
        and stats.failed == 0
    )
    assert db_session.query(PipelineRunRow).count() == 3
    c = db_session.get(CustomerRow, "CUS-000123")
    assert (
        c.latest_analysis_id
        and c.segment is not None
        and c.profile is not None
        and c.import_id == job_id
    )
    assert db_session.get(AnalysisRow, c.latest_analysis_id).run_id is not None
    assert db_session.get(CustomerRow, "CUS-000245").region_id == "makkah"
    assert (
        db_session.query(PlanRow).count() == 4
        and db_session.query(CompetitorOfferRow).count() == 1
    )


def test_import_job_counters_and_status(db_session, sample_parsed):
    job_id, _ = _import(db_session, sample_parsed)
    job = db_session.get(ImportJobRow, job_id)
    assert (
        job.status == "completed"
        and job.finished_at is not None
        and job.created_by == "test"
    )
    assert (
        job.customers_imported == 3
        and job.customers_analyzed == 3
        and job.rows_total == 162
    )


def test_forecast_fields_copied_to_customer(db_session, sample_parsed):
    _import(db_session, sample_parsed)
    c = db_session.get(CustomerRow, "CUS-000123")
    assert c.depletion_date is not None  # 6 GB/day on 150 GB runs out before renewal


def test_reimport_no_duplicates_and_expires_old(db_session):
    # Real C1 samples: CUS-000123 gets recommendations from the real stages (the fake
    # bundles in `sample_parsed` have no billing/subscription detail → insufficient_data).
    parsed = read_import(SAMPLE_IMPORT_DIR)
    _import(db_session, parsed)
    q = db_session.query(RecommendationRow).filter_by(customer_id="CUS-000123")
    per_run = q.filter_by(status="pending").count()
    assert per_run >= 1
    _import(db_session, parsed)
    assert db_session.query(CustomerRow).count() == 3
    assert q.filter_by(status="pending").count() <= per_run
    assert q.filter_by(status="expired").count() >= 1
    expired = q.filter_by(status="expired").first()
    assert expired.to_model().status == "expired"  # JSON kept in sync


def test_reimport_expires_open_alerts(db_session, sample_parsed, sample_alert):
    _import(db_session, sample_parsed)
    db_session.add(alert_row_from_model(sample_alert))
    db_session.commit()
    _import(db_session, sample_parsed)
    assert db_session.get(AlertRow, sample_alert.id).status == "expired"


def test_stage_records_persisted(db_session, sample_parsed):
    _import(db_session, sample_parsed)
    run = db_session.query(PipelineRunRow).first()
    assert [s["stage"] for s in run.stages] == [
        "s1_preparation",
        "s2_needs_analysis",
        "s3_offer_optimization",
    ]
    assert (
        run.total_tokens == 0 and run.total_cost_usd == 0.0 and run.status == "success"
    )
    assert run.total_duration_ms == sum(s["durationMs"] for s in run.stages)


def test_failing_customer_does_not_stop_import(db_session, sample_parsed):
    parsed = make_parsed(
        make_bundle("CUS-000999", "PLN-UNKNOWN", 1.0, 40), *sample_parsed.bundles
    )
    job_id, stats = _import(db_session, parsed)
    assert (
        stats.customers_imported == 4
        and stats.customers_analyzed == 3
        and stats.failed == 1
    )
    bad = db_session.query(PipelineRunRow).filter_by(customer_id="CUS-000999").one()
    assert bad.status == "failed" and bad.stages[0]["error"]
    assert db_session.get(ImportJobRow, job_id).status == "completed"


def test_all_customers_failing_marks_job_failed(db_session):
    parsed = make_parsed(make_bundle("CUS-000998", "PLN-UNKNOWN", 1.0, 40))
    job_id, stats = _import(db_session, parsed)
    assert stats.failed == 1 and db_session.get(ImportJobRow, job_id).status == "failed"


def test_errors_capped_at_200(db_session, sample_parsed):
    sample_parsed.errors = [
        {"file": "usage_daily.csv", "row": i, "column": "date", "reason": "bad"}
        for i in range(250)
    ]
    job = start_import_job(db_session, sample_parsed, "t")
    assert len(job.errors) == 200
