"""Stage 02 tests (#15)."""
from __future__ import annotations

import re
from datetime import date
from pathlib import Path

import pytest

from telsense_ai.config import load_policy
from telsense_ai.models import CustomerAnalysis
from telsense_ai.s2.analyze import analyze
from telsense_ai.s2.changes import detect_changes
from telsense_ai.s2.forecast import cycle_usages, forecast_usage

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


# ---- tests required by the issue ----

def test_spec_customer(profile_cus_000123):
    a = analyze(profile_cus_000123, load_policy(), AS_OF)
    assert a.segment == "upgrade_required"
    assert a.forecast.used_to_date_gb == pytest.approx(97.5, abs=0.5)
    assert a.forecast.daily_rate_gb == pytest.approx(6.0, abs=0.3)
    assert a.plan_suitability.fit_ratio == pytest.approx(1.2, abs=0.05)
    assert date(2026, 12, 14) <= a.forecast.depletion_date <= date(2026, 12, 15)
    assert a.explanation.ar and a.explanation.en


def test_zero_usage_no_division(profile_zero_usage):
    f = forecast_usage(profile_zero_usage, load_policy(), AS_OF)
    assert f.daily_rate_gb == 0 and f.depletion_date is None


def test_unlimited_never_upgrade_by_fit(profile_unlimited):
    a = analyze(profile_unlimited, load_policy(), AS_OF)
    assert a.plan_suitability.fit_ratio is None and a.segment != "upgrade_required"


def test_short_history_insufficient(profile_short_history):
    assert analyze(profile_short_history, load_policy(), AS_OF).segment == "insufficient_data"


def test_downgrade(profile_downgrade):
    a = analyze(profile_downgrade, load_policy(), AS_OF)
    assert a.segment == "downgrade_opportunity" and a.plan_suitability.fit_ratio <= 0.5


def test_spike_detected(profile_spike):
    ch = detect_changes(profile_spike, load_policy(), AS_OF)
    assert ch and ch[0].type == "usage_increase" and ch[0].magnitude_pct >= 25


def test_thresholds_come_from_policy(profile_cus_000123):
    p = load_policy()
    p.segmentation.upgrade_fit_ratio = 5.0
    p.segmentation.depletion_days_before_renewal = 99
    p.segmentation.repeated_addons_cycles = 9
    assert analyze(profile_cus_000123, p, AS_OF).segment != "upgrade_required"


def test_happy_customer_has_no_churn_indicators(profile_happy):
    a = analyze(profile_happy, load_policy(), AS_OF)
    assert a.segment == "optimal_plan"
    assert a.churn_indicators == [] and a.churn_risk_score == 0


def test_all_s2_templates_bilingual():
    from telsense_ai.templates.s2 import TEMPLATES

    assert all(set(v) == {"ar", "en"} and v["ar"] and v["en"] for v in TEMPLATES.values())
    assert all(k.startswith("s2.") for k in TEMPLATES)


# ---- extra robustness / contract tests ----

def test_empty_profile_does_not_raise(profile_empty):
    a = analyze(profile_empty, load_policy(), AS_OF)
    assert a.segment == "insufficient_data"
    assert a.forecast.daily_rate_gb == 0 and a.forecast.depletion_date is None


def test_spec_customer_churn_is_indicator_only(profile_cus_000123):
    a = analyze(profile_cus_000123, load_policy(), AS_OF)
    assert [c.signal for c in a.churn_indicators] == ["depletion_frustration"]
    assert 0 < a.churn_risk_score <= 1
    for c in a.churn_indicators:
        assert "Possible" in c.evidence.en and "محتمل" in c.evidence.ar


def test_cycle_usages_oldest_first_and_complete(profile_cus_000123):
    cycles = cycle_usages(profile_cus_000123)
    assert [c[0] for c in cycles] == [date(2026, 9, 21), date(2026, 10, 21)]
    assert cycles[-1][1] == date(2026, 11, 21)


def test_analysis_is_deterministic_and_camel_case(profile_cus_000123):
    a = analyze(profile_cus_000123, load_policy(), AS_OF)
    assert a.run_id is None and a.id.startswith("ANL-")
    assert a.created_at.isoformat() == "2026-12-07T09:30:00+00:00"
    data = a.model_dump(by_alias=True, mode="json")
    assert "planSuitability" in data and "churnRiskScore" in data and "depletionDate" in data["forecast"]
    assert CustomerAnalysis.model_validate(data) == a


def test_spike_customer_is_not_churn_risk(profile_spike):
    a = analyze(profile_spike, load_policy(), AS_OF)
    assert a.churn_indicators == []
    assert any("increase" in e.en for e in a.evidence)


def test_no_literal_thresholds_in_s2_logic():
    src = Path(__file__).parents[1] / "telsense_ai" / "s2"
    for f in src.glob("*.py"):
        # Module-level UPPER_CASE constants are documented method constants from #15; skip them.
        lines = [l.split("#")[0] for l in f.read_text(encoding="utf-8").splitlines()]
        code = "\n".join(l for l in lines if not re.match(r"[A-Z][A-Z0-9_]* = ", l))
        for literal in ("1.0", "0.5", "30"):
            assert not re.search(rf"(?<![\w.]){re.escape(literal)}(?![\w.])", code), f"{literal} in {f.name}"
