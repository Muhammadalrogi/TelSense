from datetime import date

import pytest

from telsense_ai.config import load_policy
from telsense_ai.s1.normalize import cycle_bounds, to_gb
from telsense_ai.s1.prepare import prepare
from telsense_ai.s1.quality import assess_quality

AS_OF = date(2026, 12, 7)


def test_cycle_bounds():
    assert cycle_bounds(21, date(2026, 12, 7)) == (date(2026, 11, 21), date(2026, 12, 21))
    assert cycle_bounds(7, date(2026, 12, 7)) == (date(2026, 12, 7), date(2027, 1, 7))


def test_to_gb():
    assert to_gb(5120, None) == 5.0 and to_gb(None, 0.67) == 0.67 and to_gb(1000, None) == 0.977
    assert to_gb(100, 2.5) == 2.5


def test_prepare_spec_customer(sample_bundle_cus_000123, catalog):
    p = prepare(sample_bundle_cus_000123, catalog, load_policy(), AS_OF)
    assert p.region_id == "riyadh" and p.subscription.data_allowance_gb == 150
    assert p.subscription.renewal_date == date(2026, 12, 21)
    assert "application_usage_unavailable" in p.data_quality.issues
    assert p.feedback_signals[0].extraction_method == "rules-v0"


def test_prepare_spec_values(sample_bundle_cus_000123, catalog):
    p = prepare(sample_bundle_cus_000123, catalog, load_policy(), AS_OF)
    first = next(u for u in p.usage_daily if u.date == date(2026, 11, 21))
    assert first.data_gb == 5.0 and first.voice_minutes == 34 and first.sms_count == 2  # spec §16.4
    assert p.addons_last_90d == 2 and p.subscription.cycle_start == date(2026, 11, 21)
    assert all(u.date < AS_OF for u in p.usage_daily)
    assert [u.date for u in p.usage_daily] == sorted(u.date for u in p.usage_daily)
    s = p.feedback_signals[0]
    assert s.needs == ["more_data"] and s.sentiment == "negative" and {"allowance", "addons"} <= set(s.topics)
    assert p.data_quality.completeness_pct == 100.0
    assert sum(len(c.addons) for c in p.billing) == 2 and p.billing[1].total_sar == 330


def test_prepare_short_history_customer(sample_import, catalog):
    b = next(x for x in sample_import.bundles if x.customer_id == "CUS-000404")
    p = prepare(b, catalog, load_policy(), AS_OF)
    assert p.region_id == "qassim" and len(p.usage_daily) == 12
    assert {"short_history", "no_billing", "application_usage_unavailable"} <= set(p.data_quality.issues)
    assert "[PHONE]" in p.feedback_signals[0].text_masked


def test_prepare_masks_text_even_if_reader_did_not(sample_bundle_cus_000123, catalog):
    fb = sample_bundle_cus_000123.feedback[0].model_copy(update={"text": "رقمي 0551234567"})
    b = sample_bundle_cus_000123.model_copy(update={"feedback": [fb]})
    assert prepare(b, catalog, load_policy(), AS_OF).feedback_signals[0].text_masked == "رقمي [PHONE]"


def test_quality_gaps(sample_bundle_cus_000123):
    b = sample_bundle_cus_000123.model_copy(update={"usage": sample_bundle_cus_000123.usage[::2]})
    q = assess_quality(b, AS_OF)
    assert "usage_gaps" in q.issues and q.completeness_pct == pytest.approx(60 * 45 / 90 + 40, abs=0.1)


def test_unknown_region_fails(sample_bundle_cus_000123, catalog):
    with pytest.raises(ValueError):
        prepare(
            sample_bundle_cus_000123.model_copy(update={"region": "Atlantis"}), catalog, load_policy(), AS_OF
        )


def test_sample_pipeline_runs(sample_import):
    from telsense_ai.pipeline import run_customer

    for b in sample_import.bundles:
        r = run_customer(b, sample_import.catalog, load_policy(), AS_OF)
        assert r.status == "success" and r.stages[0].model == "rules-v0"
