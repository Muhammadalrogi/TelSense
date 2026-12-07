"""Stage 03 tests (#16). Profile builders come from profiles.py (#15); catalog and
hand-made analyses live here so Stage 03 can be tested independently of Stage 02 numbers."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pytest

from telsense_ai.config import load_policy
from telsense_ai.models import (
    Catalog,
    CompetitorOffer,
    CustomerAnalysis,
    L10n,
    PlanSuitability,
    Provider,
    SegmentCode,
    TelecomPlan,
    UsageForecast,
)
from telsense_ai.s2.analyze import analyze
from telsense_ai.s3.candidates import Candidate, round_shortfall
from telsense_ai.s3.competitors import compare_offers
from telsense_ai.s3.optimize import optimize
from telsense_ai.s3.scoring import estimate_action

AS_OF = date(2026, 12, 7)

import profiles

# Profile fixtures (builders live in profiles.py so A0's conftest.py stays untouched).


@pytest.fixture
def profile_cus_000123():
    return profiles.profile_cus_000123()


@pytest.fixture
def profile_downgrade():
    return profiles.profile_downgrade()


@pytest.fixture
def profile_unlimited():
    return profiles.profile_unlimited()


@pytest.fixture
def profile_short_history():
    return profiles.profile_short_history()


@pytest.fixture
def profile_spike():
    return profiles.profile_spike()


@pytest.fixture
def profile_zero_usage():
    return profiles.profile_zero_usage()


@pytest.fixture
def profile_happy():
    return profiles.profile_happy()


@pytest.fixture
def profile_empty():
    return profiles.profile_empty()
T = L10n(ar="—", en="—")


# ---------------- fixtures ----------------

def _plan(pid, gb, price):
    name = f"{int(gb)} GB" if gb else "Unlimited"
    return TelecomPlan(
        id=pid, provider=Provider.self_, name=L10n(ar=f"باقة {name}", en=f"{name} plan"), monthly_price_sar=price,
        data_allowance_gb=gb, voice_minutes=None, benefits=[], is_internal=True,
        valid_from=date(2026, 1, 1), valid_to=None,
    )


def _offer(oid, price, gb, valid_until=date(2026, 12, 31)):
    return CompetitorOffer(
        id=oid, provider=Provider.mvno_other, plan_name=f"Example {gb}GB", monthly_price_sar=price,
        data_allowance_gb=gb, benefits=[], eligibility="new customers only", valid_until=valid_until,
        source_url="https://example.com/offer", last_verified_at=datetime(2026, 12, 5, 12, tzinfo=timezone.utc),
    )


PLANS = [
    _plan("PLN-050", 50, 100), _plan("PLN-100", 100, 200), _plan("PLN-150", 150, 300),
    _plan("PLN-200", 200, 350), _plan("PLN-UNL", None, 450),
]


@pytest.fixture
def catalog():
    return Catalog(plans=PLANS, competitor_offers=[_offer("OFR-C-0099", 320, 200)])


@pytest.fixture
def catalog_without_better_offers():
    return Catalog(plans=PLANS, competitor_offers=[_offer("OFR-C-0099", 320, 200)])


@pytest.fixture
def catalog_with_OFR_C_0042():
    return Catalog(
        plans=PLANS,
        competitor_offers=[
            _offer("OFR-C-0099", 320, 200),
            _offer("OFR-C-0042", 199, 120),
            _offer("OFR-C-OLD", 99, 150, valid_until=date(2026, 11, 30)),  # expired → excluded
        ],
    )


def _analysis(profile, segment, predicted, next_cycle, depletion=None, churn=0.0, used=0.0, rate=0.0):
    return CustomerAnalysis(
        id="ANL-55021", customer_id=profile.customer_id, run_id=None, segment=segment,
        forecast=UsageForecast(
            cycle_start=profile.subscription.cycle_start, cycle_end=profile.subscription.renewal_date,
            used_to_date_gb=used, daily_rate_gb=rate, predicted_cycle_usage_gb=predicted,
            predicted_next_cycle_usage_gb=next_cycle, depletion_date=depletion,
            method="weighted_daily_rate_v0", confidence=0.78,
        ),
        detected_changes=[], plan_suitability=PlanSuitability(fit_ratio=None, assessment=T),
        churn_indicators=[], churn_risk_score=churn, evidence=[], explanation=T, confidence=0.78,
        created_at=datetime(2026, 12, 7, 9, 30, tzinfo=timezone.utc),
    )


@pytest.fixture
def analysis_cus_000123(profile_cus_000123):
    """Exactly the §16.5 example: predicted 180 GB, next 176 GB, depletion 14 Dec."""
    return _analysis(profile_cus_000123, SegmentCode.upgrade_required, 180.0, 176.0,
                     depletion=date(2026, 12, 14), used=97.5, rate=6.0)


@pytest.fixture
def analysis_downgrade(profile_downgrade):
    return analyze(profile_downgrade, load_policy(), AS_OF)


@pytest.fixture
def profile_optimal(profile_happy):
    return profile_happy


@pytest.fixture
def analysis_optimal(profile_happy):
    return analyze(profile_happy, load_policy(), AS_OF)


@pytest.fixture
def profile_cus_000310():
    """PLN-150 at 300 SAR using ~3 GB/day (~90 GB/month) → optimal plan; a 199 SAR/120 GB offer fits."""
    return profiles.make_profile(customer_id="CUS-000310", usage=profiles._days(AS_OF - timedelta(days=90), AS_OF, lambda d: 3.0))


@pytest.fixture
def analysis_cus_000310(profile_cus_000310):
    return analyze(profile_cus_000310, load_policy(), AS_OF)


# ---------------- tests required by the issue ----------------

def test_spec_customer_best_is_addon(profile_cus_000123, analysis_cus_000123, catalog):
    recs = optimize(profile_cus_000123, analysis_cus_000123, catalog, load_policy(), AS_OF)
    best = recs[0]
    assert best.type == "personalized_addon"
    assert best.offer.extra_data_gb == 30 and best.offer.price_sar == 30
    assert best.estimated_business_impact.offer_cost_sar == pytest.approx(6.0)
    assert best.estimated_business_impact.monthly_revenue_delta_sar == pytest.approx(30.0)
    assert best.estimated_business_impact.is_estimate is True
    assert any(a.type == "upgrade_plan" for a in best.alternatives)
    assert best.recommended_timing.action == "mid_cycle"


def test_downgrade_customer(profile_downgrade, analysis_downgrade, catalog):
    best = optimize(profile_downgrade, analysis_downgrade, catalog, load_policy(), AS_OF)[0]
    assert best.type == "downgrade_plan" and best.offer.target_plan_id == "PLN-050"
    assert best.estimated_customer_benefit.monthly_saving_sar == pytest.approx(100.0)
    assert best.approval_value_sar == pytest.approx(100.0)  # > employee limit 50 → escalation
    assert best.recommended_timing.action == "pre_renewal"


def test_happy_optimal_is_no_action(profile_optimal, analysis_optimal, catalog_without_better_offers):
    assert optimize(profile_optimal, analysis_optimal, catalog_without_better_offers, load_policy(), AS_OF)[0].type == "no_action"


def test_better_competitor(profile_cus_000310, analysis_cus_000310, catalog_with_OFR_C_0042):
    p = load_policy()
    comps = compare_offers(profile_cus_000310, analysis_cus_000310, catalog_with_OFR_C_0042, p)
    assert comps[0].offer_id == "OFR-C-0042" and comps[0].better_for_customer
    assert "OFR-C-OLD" not in {c.offer_id for c in comps}
    types = {r.type for r in optimize(profile_cus_000310, analysis_cus_000310, catalog_with_OFR_C_0042, p, AS_OF)}
    assert "competitive_match" in types


def test_insufficient_data_returns_empty(profile_short_history, catalog):
    a = analyze(profile_short_history, load_policy(), AS_OF)
    assert optimize(profile_short_history, a, catalog, load_policy(), AS_OF) == []


def test_discount_never_exceeds_policy(profile_cus_000310, analysis_cus_000310, profile_downgrade, analysis_downgrade, catalog_with_OFR_C_0042):
    p = load_policy()
    recs = optimize(profile_cus_000310, analysis_cus_000310, catalog_with_OFR_C_0042, p, AS_OF)
    recs += optimize(profile_downgrade, analysis_downgrade, catalog_with_OFR_C_0042, p, AS_OF)
    assert all((r.offer is None or (r.offer.discount_pct or 0) <= p.optimization.max_discount_pct) for r in recs)


def test_estimate_action_reestimates(profile_downgrade, analysis_downgrade, catalog):
    sa = estimate_action(
        profile_downgrade, analysis_downgrade,
        Candidate(type="discount_current_plan", discount_pct=10, target_plan_id=None, extra_data_gb=None, price_sar=None, benefit=None),
        catalog, load_policy(),
    )
    assert sa.business_impact.monthly_revenue_delta_sar == pytest.approx(-20.0)


# ---------------- extra tests ----------------

def test_engine_is_not_upsell_only(profile_downgrade, analysis_downgrade, profile_optimal, analysis_optimal, catalog):
    p = load_policy()
    assert optimize(profile_downgrade, analysis_downgrade, catalog, p, AS_OF)[0].type == "downgrade_plan"
    assert optimize(profile_optimal, analysis_optimal, catalog, p, AS_OF)[0].type == "no_action"


def test_upgrade_target_covers_need_with_headroom(profile_cus_000123, analysis_cus_000123, catalog):
    recs = optimize(profile_cus_000123, analysis_cus_000123, catalog, load_policy(), AS_OF)
    up = next(r for r in recs if r.type == "upgrade_plan")
    assert up.offer.target_plan_id == "PLN-200"  # 176 × 1.05 = 184.8 GB → cheapest ≥ that above 300 SAR
    assert up.estimated_business_impact.monthly_revenue_delta_sar == pytest.approx(50.0)


def test_offers_and_timing_contract(profile_cus_000123, analysis_cus_000123, catalog):
    recs = optimize(profile_cus_000123, analysis_cus_000123, catalog, load_policy(), AS_OF)
    best = recs[0]
    assert best.offer_id == best.offer.id and best.offer.id.startswith("OFR-")
    assert best.offer.valid_until == date(2026, 12, 21) and best.offer.requires_customer_consent
    assert best.recommended_timing.send_at == datetime(2026, 12, 11, 8, tzinfo=timezone.utc)
    assert 1 <= len(best.reasons) <= 3 and best.reasons[0].ar and best.reasons[0].en
    assert len(best.alternatives) <= 2
    keep = next(r for r in recs if r.type == "keep_plan")
    assert keep.offer is None and keep.score == 0.0 and keep.recommended_timing.action == "employee_reviewed"
    data = best.model_dump(by_alias=True, mode="json")
    assert data["estimatedBusinessImpact"]["isEstimate"] is True and "approvalValueSar" in data


def test_high_churn_adds_free_extra_data(profile_cus_000123, catalog):
    a = _analysis(profile_cus_000123, SegmentCode.upgrade_required, 180.0, 176.0, depletion=date(2026, 12, 14), churn=0.6)
    types = {r.type for r in optimize(profile_cus_000123, a, catalog, load_policy(), AS_OF)}
    assert {"extra_data", "temporary_promotion"} <= types


def test_round_shortfall():
    assert [round_shortfall(x) for x in (0, 1, 2.4, 30, 32.4, 32.6, 182.82 - 150)] == [0, 5, 5, 30, 30, 35, 35]


def test_end_to_end_s2_to_s3(profile_cus_000123, catalog):
    p = load_policy()
    a = analyze(profile_cus_000123, p, AS_OF)
    recs = optimize(profile_cus_000123, a, catalog, p, AS_OF)
    assert recs[0].type in {"personalized_addon", "upgrade_plan"}
    assert recs[0].analysis_id == a.id


def test_all_s3_templates_bilingual():
    from telsense_ai.templates.s3 import TEMPLATES
    assert all(k.startswith("s3.") and set(v) == {"ar", "en"} and v["ar"] and v["en"] for k, v in TEMPLATES.items())
    from telsense_ai.models import RecommendationType
    assert all(f"s3.retention_note.{t.value}" in TEMPLATES for t in RecommendationType)


def test_addon_covers_rounded_shortfall(profile_cus_000123, catalog):
    """Regression: 182 GB predicted on 150 GB -> 30 GB add-on leaves no gap (was charged a 5 GB minimum)."""
    a = _analysis(profile_cus_000123, SegmentCode.upgrade_required, 182.0, 181.07, depletion=date(2026, 12, 15))
    recs = optimize(profile_cus_000123, a, catalog, load_policy(), AS_OF)
    addon = next(r for r in recs if r.type == "personalized_addon")
    assert addon.offer.extra_data_gb == 30
    assert addon.estimated_customer_benefit.monthly_saving_sar == pytest.approx(60.0)  # 300 + 30x3 - (300 + 30)
    assert recs[0].type == "personalized_addon"
