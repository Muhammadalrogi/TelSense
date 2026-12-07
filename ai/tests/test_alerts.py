"""Alert rules tests (#17). Reuses Stage 03 catalog/analysis helpers from test_s3.py."""
from __future__ import annotations

from datetime import date, timedelta

import pytest

import profiles
from telsense_ai.alerts import generate_alerts
from telsense_ai.config import load_policy
from telsense_ai.models import Catalog, SegmentCode
from telsense_ai.s2.analyze import analyze
from telsense_ai.s3.optimize import optimize
from test_s3 import PLANS, _analysis, _offer

AS_OF = date(2026, 12, 7)


@pytest.fixture
def policy():
    return load_policy()


@pytest.fixture
def catalog():
    return Catalog(plans=PLANS, competitor_offers=[_offer("OFR-C-0099", 320, 200)])


@pytest.fixture
def catalog_with_OFR_C_0042():
    return Catalog(plans=PLANS, competitor_offers=[_offer("OFR-C-0099", 320, 200), _offer("OFR-C-0042", 199, 120)])


@pytest.fixture
def profile_cus_000123():
    return profiles.profile_cus_000123()


@pytest.fixture
def analysis_cus_000123(profile_cus_000123):
    return _analysis(profile_cus_000123, SegmentCode.upgrade_required, 180.0, 176.0,
                     depletion=date(2026, 12, 14), used=97.5, rate=6.0)


@pytest.fixture
def recs_cus_000123(profile_cus_000123, analysis_cus_000123, catalog, policy):
    return optimize(profile_cus_000123, analysis_cus_000123, catalog, policy, AS_OF)


@pytest.fixture
def profile_cus_000310():
    return profiles.make_profile(customer_id="CUS-000310", usage=profiles._days(AS_OF - timedelta(days=90), AS_OF, lambda d: 3.0))


def _run(profile, catalog, policy, analysis=None):
    a = analysis or analyze(profile, policy, AS_OF)
    recs = optimize(profile, a, catalog, policy, AS_OF)
    return generate_alerts(profile, a, recs, catalog, policy, AS_OF), recs


# ---------------- tests required by the issue ----------------

def test_depletion_alert_for_spec_customer(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog, policy):
    al = generate_alerts(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog, policy, AS_OF)
    d = next(a for a in al if a.type == "data_depletion_risk")
    assert d.severity == "high" and d.recommendation_id == recs_cus_000123[0].id
    assert {e.metric for e in d.evidence} >= {"dailyRate", "remaining"}
    assert "repeated_addons" in {a.type for a in al}


def test_one_alert_per_type(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog_with_OFR_C_0042, policy):
    types = [a.type for a in generate_alerts(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog_with_OFR_C_0042, policy, AS_OF)]
    assert len(types) == len(set(types))


def test_competitor_alert_wording(profile_cus_000310, catalog_with_OFR_C_0042, policy):
    al, _ = _run(profile_cus_000310, catalog_with_OFR_C_0042, policy)
    a = next(a for a in al if a.type == "competitor_offer")
    assert "leave" not in a.reason.en.lower() and "سيغادر" not in a.reason.ar
    assert "may be more suitable" in a.reason.en
    assert {e.metric for e in a.evidence} == {"offerId", "provider", "monthlyPriceSar", "currentPriceSar"}
    assert "churn_risk" not in {x.type for x in al}  # a better offer alone is not churn evidence


def test_no_alerts_for_happy_customer(catalog, policy):
    al, recs = _run(profiles.profile_happy(), catalog, policy)
    assert recs[0].type == "no_action"
    assert al == []


# ---------------- extra tests ----------------

def test_every_alert_explains_why(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog_with_OFR_C_0042, policy):
    for a in generate_alerts(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog_with_OFR_C_0042, policy, AS_OF):
        assert a.reason.ar and a.reason.en and a.evidence
        assert a.id.startswith("ALR-") and a.created_at.isoformat() == "2026-12-07T09:30:00+00:00"
        assert a.status == "open"


def test_spec_customer_alert_set(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog, policy):
    types = {a.type for a in generate_alerts(profile_cus_000123, analysis_cus_000123, recs_cus_000123, catalog, policy, AS_OF)}
    # complaint topic "allowance" also triggers negative_feedback_price_fit (rule: price or allowance)
    assert types == {"data_depletion_risk", "repeated_addons", "negative_feedback_price_fit", "offer_available"}


def test_overprovisioned_links_downgrade(catalog, policy):
    al, recs = _run(profiles.profile_downgrade(), catalog, policy)
    o = next(a for a in al if a.type == "overprovisioned")
    assert o.severity == "medium" and o.recommendation_id == recs[0].id and recs[0].type == "downgrade_plan"


def test_spike_severity_from_policy(catalog, policy):
    al, _ = _run(profiles.profile_spike(), catalog, policy)
    s = next(a for a in al if a.type == "usage_spike")
    assert s.severity == "high"  # +100 % >= spike_severity_high_pct (50)
    policy.alerts.spike_severity_high_pct = 500
    al, _ = _run(profiles.profile_spike(), catalog, policy)
    assert next(a for a in al if a.type == "usage_spike").severity == "medium"


def test_medium_depletion_when_close_to_renewal(profile_cus_000123, catalog, policy):
    a = _analysis(profile_cus_000123, SegmentCode.upgrade_required, 160.0, 160.0, depletion=date(2026, 12, 18), used=97.5, rate=6.0)
    recs = optimize(profile_cus_000123, a, catalog, policy, AS_OF)
    d = next(x for x in generate_alerts(profile_cus_000123, a, recs, catalog, policy, AS_OF) if x.type == "data_depletion_risk")
    assert d.severity == "medium"  # 3 days before renewal < 5


def test_churn_risk_is_an_indicator(profile_cus_000123, catalog, policy):
    a = _analysis(profile_cus_000123, SegmentCode.upgrade_required, 180.0, 176.0, depletion=date(2026, 12, 14), churn=0.6)
    recs = optimize(profile_cus_000123, a, catalog, policy, AS_OF)
    c = next(x for x in generate_alerts(profile_cus_000123, a, recs, catalog, policy, AS_OF) if x.type == "churn_risk")
    assert c.severity == "high" and "not a confirmed intention" in c.reason.en and "وليس تأكيداً" in c.reason.ar


def test_negative_price_feedback_alert(catalog, policy):
    p = profiles.make_profile(
        customer_id="CUS-PRICE", allowance=100.0, price=200.0,
        usage=profiles._days(AS_OF - timedelta(days=90), AS_OF, lambda d: 2.5),
        feedback=[profiles._signal("negative", topics=["price"])],
    )
    al, _ = _run(p, catalog, policy)
    n = next(a for a in al if a.type == "negative_feedback_price_fit")
    assert "price" in n.reason.en and "السعر" in n.reason.ar


def test_needs_change_on_usage_drop(catalog, policy):
    drop_from = AS_OF - timedelta(days=7)
    p = profiles.make_profile(customer_id="CUS-DROP", allowance=200.0,
                              usage=profiles._days(AS_OF - timedelta(days=60), AS_OF, lambda d: 1.0 if d >= drop_from else 4.0))
    al, _ = _run(p, catalog, policy)
    n = next(a for a in al if a.type == "needs_change")
    assert n.severity == "low"
