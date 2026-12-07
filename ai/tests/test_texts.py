"""Notification drafts and template audit (#17)."""
from __future__ import annotations

import re
from datetime import date, timedelta
from pathlib import Path

import profiles
import pytest
from test_s3 import PLANS, _analysis, _offer

from telsense_ai.config import load_policy
from telsense_ai.models import Catalog, RecommendationType, SegmentCode
from telsense_ai.s2.analyze import analyze
from telsense_ai.s3.optimize import optimize
from telsense_ai.texts import TEMPLATES, notification_draft

AS_OF = date(2026, 12, 7)
PKG = Path(__file__).parents[1] / "telsense_ai"
MAX_SMS = 160


@pytest.fixture
def profile_cus_000123():
    return profiles.profile_cus_000123()


@pytest.fixture
def recs_cus_000123(profile_cus_000123):
    cat = Catalog(plans=PLANS, competitor_offers=[])
    a = _analysis(profile_cus_000123, SegmentCode.upgrade_required, 180.0, 176.0, depletion=date(2026, 12, 14))
    return optimize(profile_cus_000123, a, cat, load_policy(), AS_OF)


# ---------------- tests required by the issue ----------------

def test_notification_draft_numbers(recs_cus_000123, profile_cus_000123):
    d = notification_draft(recs_cus_000123[0], profile_cus_000123)
    assert "30" in d.en and "30" in d.ar and len(d.en) <= MAX_SMS and len(d.ar) <= MAX_SMS
    assert "30.0" not in d.en


def test_every_render_key_exists():
    keys = set()
    for f in PKG.rglob("*.py"):
        keys |= set(re.findall(r'render\(\s*"([^"]+)"', f.read_text(encoding="utf-8")))
    assert keys, "regex found no render() calls"
    missing = sorted(k for k in keys if k not in TEMPLATES)
    assert not missing, missing
    for k in keys:
        assert TEMPLATES[k]["ar"] and TEMPLATES[k]["en"]


def test_no_certainty_churn_wording():
    for v in TEMPLATES.values():
        assert not re.search(r"will (leave|churn)|is leaving", v["en"], re.IGNORECASE)
        assert "سيغادر" not in v["ar"] and "سينتقل حتماً" not in v["ar"]


# ---------------- extra tests ----------------

def test_dynamic_template_families_complete():
    for t in RecommendationType:
        assert f"s3.summary.{t.value}" in TEMPLATES and f"s3.retention_note.{t.value}" in TEMPLATES
        if t not in (RecommendationType.no_action, RecommendationType.keep_plan):
            assert f"notification.{t.value}" in TEMPLATES
    assert "notification.generic" in TEMPLATES


def test_all_templates_bilingual():
    assert all(set(v) == {"ar", "en"} and v["ar"] and v["en"] for v in TEMPLATES.values())


def test_notifications_have_no_name_or_phone():
    for k, v in TEMPLATES.items():
        if k.startswith("notification."):
            for text in v.values():
                assert "{name" not in text and "{phone" not in text and not re.search(r"\d{9,}", text)


def _all_recs():
    p = load_policy()
    cat = Catalog(plans=PLANS, competitor_offers=[_offer("OFR-C-0042", 199, 120)])
    cases = [
        profiles.profile_cus_000123(), profiles.profile_downgrade(), profiles.profile_happy(),
        profiles.make_profile(customer_id="CUS-000310", usage=profiles._days(AS_OF - timedelta(days=90), AS_OF, lambda d: 3.0)),
    ]
    out = []
    for prof in cases:
        out += [(prof, r) for r in optimize(prof, analyze(prof, p, AS_OF), cat, p, AS_OF)]
    hi = profiles.profile_cus_000123()
    a = _analysis(hi, SegmentCode.upgrade_required, 180.0, 176.0, depletion=date(2026, 12, 14), churn=0.6)
    out += [(hi, r) for r in optimize(hi, a, cat, p, AS_OF)]
    return out


def test_every_draft_fits_an_sms_and_has_no_placeholders():
    seen = set()
    for prof, rec in _all_recs():
        d = notification_draft(rec, prof)
        seen.add(rec.type.value)
        for text in (d.en, d.ar):
            assert len(text) <= MAX_SMS, (rec.type, text)
            assert "{" not in text and "None" not in text
    assert {"personalized_addon", "upgrade_plan", "downgrade_plan", "competitive_match", "extra_data"} <= seen


def test_downgrade_draft_mentions_saving():
    prof = profiles.profile_downgrade()
    p = load_policy()
    rec = optimize(prof, analyze(prof, p, AS_OF), Catalog(plans=PLANS, competitor_offers=[]), p, AS_OF)[0]
    d = notification_draft(rec, prof)
    assert "100" in d.en and "PLN-050" in d.en
