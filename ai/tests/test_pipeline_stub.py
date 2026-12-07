from datetime import date

from telsense_ai.config import load_policy
from telsense_ai.models import RecommendationType, RegionId, SegmentCode
from telsense_ai.pipeline import run_customer
from telsense_ai.s1.prepare import prepare

AS_OF = date(2026, 12, 7)


def test_stub_pipeline_never_raises(minimal_bundle, minimal_catalog):
    r = run_customer(minimal_bundle, minimal_catalog, load_policy(), AS_OF)
    assert r.status in {"success", "failed"} and [s.stage for s in r.stages] == [
        "s1_preparation",
        "s2_needs_analysis",
        "s3_offer_optimization",
    ]
    assert all(s.tokens_in == 0 and s.cost_usd == 0.0 for s in r.stages)


def _with_history(bundle, days: int = 60):
    """minimal_bundle has 20 days of usage — below policy min_history_days since Stage 02 (#15) is real."""
    from datetime import timedelta

    from telsense_ai.models import RawUsageRow

    first = AS_OF - timedelta(days=days)
    return bundle.model_copy(
        update={"usage": [RawUsageRow(date=first + timedelta(days=i), data_mb=6000) for i in range(days)]}
    )


def test_pipeline_success_shape(minimal_bundle, minimal_catalog):
    r = run_customer(_with_history(minimal_bundle), minimal_catalog, load_policy(), AS_OF)
    assert r.status == "success" and [s.model for s in r.stages] == ["rules-v0", "template-v0", "template-v0"]
    assert r.analysis.segment == SegmentCode.upgrade_required  # ~5.86 GB/day on 150 GB
    assert r.recommendations and r.recommendations[0].notification_draft is not None
    assert r.recommendations[0].type == RecommendationType.personalized_addon
    assert "data_depletion_risk" in {a.type for a in r.alerts}


def test_short_history_is_insufficient_and_skips_s3(minimal_bundle, minimal_catalog):
    r = run_customer(minimal_bundle, minimal_catalog, load_policy(), AS_OF)  # 20 days of usage
    assert r.status == "success" and r.analysis.segment == SegmentCode.insufficient_data
    assert r.recommendations == [] and r.stages[2].skip_reason == "insufficient_data"


def test_pipeline_stage_failure_is_captured(monkeypatch, minimal_bundle, minimal_catalog):
    monkeypatch.setattr("telsense_ai.pipeline.analyze", lambda *a, **k: 1 / 0)
    r = run_customer(minimal_bundle, minimal_catalog, load_policy(), AS_OF)
    assert r.status == "failed" and r.stages[1].status == "failed" and r.stages[2].status == "skipped"
    assert "division by zero" in r.stages[1].error and r.profile is not None and r.analysis is None


def test_insufficient_data_skips_s3(monkeypatch, minimal_bundle, minimal_catalog):
    from telsense_ai.s2 import analyze as s2

    real = s2.analyze

    def fake(profile, policy, as_of):
        return real(profile, policy, as_of).model_copy(update={"segment": SegmentCode.insufficient_data})

    monkeypatch.setattr("telsense_ai.pipeline.analyze", fake)
    r = run_customer(minimal_bundle, minimal_catalog, load_policy(), AS_OF)
    assert r.status == "success" and r.recommendations == []
    assert r.stages[2].status == "skipped" and r.stages[2].skip_reason == "insufficient_data"


def test_prepare_stub_maps_bundle(minimal_bundle, minimal_catalog):
    p = prepare(minimal_bundle, minimal_catalog, load_policy(), AS_OF)
    assert p.region_id == RegionId.riyadh
    assert abs(p.usage_daily[0].data_gb - 6000 / 1024) < 1e-3  # rounded to 3 dp (A1)
    assert p.subscription.cycle_start == date(2026, 11, 21) and p.subscription.renewal_date == date(
        2026, 12, 21
    )
    assert p.subscription.data_allowance_gb == 150.0 and p.subscription.monthly_price_sar == 300.0


def test_unknown_region_fails_s1_without_raising(minimal_bundle, minimal_catalog):
    b = minimal_bundle.model_copy(update={"region": "Atlantis"})  # the reader rejects these rows (A1)
    r = run_customer(b, minimal_catalog, load_policy(), AS_OF)
    assert r.status == "failed" and r.stages[0].status == "failed" and "Atlantis" in r.stages[0].error


def test_unknown_plan_fails_s1_without_raising(minimal_bundle, minimal_catalog):
    b = minimal_bundle.model_copy(update={"plan_id": "PLN-999"})
    r = run_customer(b, minimal_catalog, load_policy(), AS_OF)
    assert r.status == "failed" and r.stages[0].status == "failed"
    assert [s.status for s in r.stages[1:]] == ["skipped", "skipped"]


def test_cycle_bounds_edges():
    from telsense_ai.s1.prepare import cycle_bounds

    assert cycle_bounds(21, date(2026, 12, 21)) == (date(2026, 12, 21), date(2027, 1, 21))
    assert cycle_bounds(31, date(2026, 11, 15)) == (date(2026, 10, 31), date(2026, 11, 30))
    assert cycle_bounds(30, date(2027, 2, 28)) == (date(2027, 2, 28), date(2027, 3, 30))
    assert cycle_bounds(5, date(2027, 1, 2)) == (date(2026, 12, 5), date(2027, 1, 5))


def test_result_serialises_to_camel_json(minimal_bundle, minimal_catalog):
    data = run_customer(minimal_bundle, minimal_catalog, load_policy(), AS_OF).model_dump(
        by_alias=True, mode="json"
    )
    assert data["stages"][0]["durationMs"] >= 0 and data["profile"]["regionId"] == "riyadh"
    assert "depletionDate" in data["analysis"]["forecast"]  # value owned by S2 (A2)
