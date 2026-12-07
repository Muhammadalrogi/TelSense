import re
from datetime import date

import pytest

from telsense_ai.config import load_policy
from telsense_ai.ids import new_id
from telsense_ai.models import (
    AlertType,
    BusinessImpact,
    CustomerBenefit,
    L10n,
    NotificationTrigger,
    Recommendation,
    RecommendationStatus,
    RecommendationType,
    RecommendedTiming,
    RegionId,
    SegmentCode,
)
from telsense_ai.regions import REGIONS, normalize_region
from telsense_ai.texts import TEMPLATES, render


def _recommendation(now) -> Recommendation:
    return Recommendation(
        id="REC-0001ABCD",
        customer_id="CUS-000123",
        analysis_id="ANL-0001ABCD",
        type=RecommendationType.keep_plan,
        offer=None,
        offer_id=None,
        alternatives=[],
        reasons=[L10n(ar="سبب", en="reason")],
        estimated_customer_benefit=CustomerBenefit(
            monthly_saving_sar=None, extra_data_gb=None, description=L10n(ar="-", en="-")
        ),
        estimated_business_impact=BusinessImpact(
            monthly_revenue_delta_sar=0.0, offer_cost_sar=0.0, retention_value_note=L10n(ar="-", en="-")
        ),
        recommended_timing=RecommendedTiming(action=NotificationTrigger.employee_reviewed, send_at=None),
        notification_draft=None,
        score=0.0,
        approval_value_sar=0.0,
        created_at=now,
    )


def test_camel_case_round_trip(now):
    rec = _recommendation(now)
    data = rec.model_dump(by_alias=True, mode="json")
    assert "estimatedBusinessImpact" in data and data["estimatedBusinessImpact"]["isEstimate"] is True
    assert data["status"] == "pending" and data["outcome"] == "none"
    assert Recommendation.model_validate(data) == rec


def test_snake_case_names_also_accepted(now):
    rec = _recommendation(now)
    assert Recommendation.model_validate(rec.model_dump()) == rec
    assert rec.status is RecommendationStatus.pending


def test_enums_match_spec():
    assert {s.value for s in SegmentCode} == {
        "upgrade_required",
        "optimal_plan",
        "downgrade_opportunity",
        "insufficient_data",
    }
    assert len(RecommendationType) == 11 and len(AlertType) == 9 and len(RegionId) == 13


def test_normalize_region():
    assert normalize_region("مكة") == RegionId.makkah
    assert normalize_region("Eastern Province") == RegionId.eastern
    assert normalize_region("RIYADH") == RegionId.riyadh
    assert normalize_region("Atlantis") is None


@pytest.mark.parametrize(
    "text,expected",
    [
        ("Mecca", "makkah"),
        ("Makkah", "makkah"),
        ("الشرقية", "eastern"),
        ("Al Jouf", "jawf"),
        ("  المدينة المنورة ", "madinah"),
        ("jazan", "jazan"),
        ("", None),
    ],
)
def test_normalize_region_aliases(text, expected):
    assert normalize_region(text) == (RegionId(expected) if expected else None)


def test_regions_cover_all_ids():
    assert set(REGIONS) == set(RegionId) and REGIONS[RegionId.jawf].ar == "الجوف"


def test_policy_loads_defaults():
    p = load_policy()
    assert (
        p.status == "proposed"
        and p.segmentation.upgrade_fit_ratio == 1.0
        and p.approval.employee_limit_sar == 50
    )
    assert p.optimization.retention_uplift["downgrade_plan"] == 0.5
    assert p.alerts.competitor_price_advantage_pct == 20 and p.as_of_date == date(2026, 12, 7)


def test_policy_path_env_override(tmp_path, monkeypatch):
    src = load_policy()
    custom = src.model_copy(update={"approval": src.approval.model_copy(update={"employee_limit_sar": 99})})
    path = tmp_path / "p.yaml"
    import yaml

    path.write_text(yaml.safe_dump(custom.model_dump(mode="json")), encoding="utf-8")
    monkeypatch.setenv("POLICY_PATH", str(path))
    assert load_policy().approval.employee_limit_sar == 99


def test_new_id_format():
    assert re.fullmatch(r"REC-[0-9A-F]{8}", new_id("REC"))
    assert new_id("REC") != new_id("REC")


def test_render_templates():
    assert set(render("generic.placeholder").model_dump()) == {"ar", "en"}
    assert "notification.generic" in TEMPLATES
    with pytest.raises(KeyError):
        render("does.not.exist")
