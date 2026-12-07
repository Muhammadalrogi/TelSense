"""Synthetic generator tests (#12).

Besides the required tests, `_validate` applies the row rules of docs/DATA_IMPORT_FORMAT.md §4 so the files are
known to import cleanly before A1's reader (#14) is merged. The read_import() check itself belongs to #14 / #27.
"""
from __future__ import annotations

import csv
import time
from collections import Counter
from datetime import date, datetime
from pathlib import Path

import pytest

from telsense_ai.models import SegmentCode
from telsense_ai.regions import normalize_region
from telsense_ai.synthetic.generate import (
    EXPECTED_SEGMENT,
    GOLDEN_CUSTOMERS,
    GOLDEN_EXPECTATIONS,
    GOLDEN_LIVE,
    SCENARIO_SHARES,
    build_customers,
    generate_dataset,
    generate_live_pack,
    main,
)

FILES = ["customers", "subscriptions", "usage_daily", "billing", "addons", "feedback", "plans", "competitor_offers"]
REQUIRED = {  # ★ columns from DATA_IMPORT_FORMAT.md §3
    "customers": {"customer_id", "region", "tenure_months"},
    "subscriptions": {"customer_id", "plan_id", "start_date", "cycle_start_day"},
    "usage_daily": {"customer_id", "date"},
    "plans": {"plan_id", "name_en", "monthly_price_sar"},
    "billing": {"customer_id", "cycle_start", "cycle_end", "plan_charge_sar"},
    "addons": {"customer_id", "name", "data_gb", "price_sar", "purchased_at"},
    "feedback": {"customer_id", "type", "text", "received_at"},
    "competitor_offers": {"offer_id", "provider", "plan_name", "monthly_price_sar", "source_url", "last_verified_at"},
}
FEEDBACK_TYPES = {"complaint", "suggestion", "survey", "call_transcript", "general"}
PROVIDERS = {"stc", "mobily", "zain", "mvno_other"}


def _rows(d: Path, name: str) -> list[dict]:
    with open(d / f"{name}.csv", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def _header(d: Path, name: str) -> list[str]:
    with open(d / f"{name}.csv", encoding="utf-8-sig", newline="") as fh:
        return next(csv.reader(fh))


def _validate(d: Path) -> list[tuple[str, int, str]]:
    """Row problems per DATA_IMPORT_FORMAT.md §4 as (file, row, reason); row 2 = first data row."""
    bad: list[tuple[str, int, str]] = []
    customers = {r["customer_id"] for r in _rows(d, "customers")}
    plans = {r["plan_id"] for r in _rows(d, "plans")}
    for i, r in enumerate(_rows(d, "customers"), start=2):
        if normalize_region(r["region"]) is None:
            bad.append(("customers", i, "unknown region"))
        if int(r["tenure_months"]) < 0:
            bad.append(("customers", i, "negative tenure"))
    for i, r in enumerate(_rows(d, "subscriptions"), start=2):
        date.fromisoformat(r["start_date"])
        if r["customer_id"] not in customers or r["plan_id"] not in plans or not 1 <= int(r["cycle_start_day"]) <= 28:
            bad.append(("subscriptions", i, "bad reference or cycle day"))
    seen = set()
    for i, r in enumerate(_rows(d, "usage_daily"), start=2):
        date.fromisoformat(r["date"])
        if r["customer_id"] not in customers:
            bad.append(("usage_daily", i, "unknown customer_id"))
        elif not (r["data_mb"] or r["data_gb"]):
            bad.append(("usage_daily", i, "no volume"))
        elif float(r["data_mb"] or r["data_gb"]) < 0 or min(int(r["voice_minutes"]), int(r["sms_count"])) < 0:
            bad.append(("usage_daily", i, "negative value"))
        key = (r["customer_id"], r["date"])
        if key in seen:
            bad.append(("usage_daily", i, "duplicate day"))
        seen.add(key)
    for i, r in enumerate(_rows(d, "billing"), start=2):
        if r["customer_id"] not in customers or date.fromisoformat(r["cycle_end"]) < date.fromisoformat(r["cycle_start"]):
            bad.append(("billing", i, "bad row"))
    for i, r in enumerate(_rows(d, "addons"), start=2):
        date.fromisoformat(r["purchased_at"])
        if r["customer_id"] not in customers or float(r["data_gb"]) < 0 or float(r["price_sar"]) < 0:
            bad.append(("addons", i, "bad row"))
    for i, r in enumerate(_rows(d, "feedback"), start=2):
        datetime.fromisoformat(r["received_at"].replace("Z", "+00:00"))
        if r["customer_id"] not in customers or r["type"] not in FEEDBACK_TYPES or not r["text"]:
            bad.append(("feedback", i, "bad row"))
    for i, r in enumerate(_rows(d, "competitor_offers"), start=2):
        datetime.fromisoformat(r["last_verified_at"].replace("Z", "+00:00"))
        if r["provider"] not in PROVIDERS or not r["plan_name"].startswith("Sample —") or r["is_synthetic"] != "true":
            bad.append(("competitor_offers", i, "bad row"))
    return bad


@pytest.fixture(scope="module")
def seed500(tmp_path_factory):
    d = tmp_path_factory.mktemp("seed500")
    t = time.perf_counter()
    generate_dataset(d, customers=500, seed=42)
    return d, time.perf_counter() - t


# ---------------- tests required by the issue ----------------

def test_files_and_columns(tmp_path):
    generate_dataset(tmp_path, customers=60, seed=1)
    for f in FILES:
        assert (tmp_path / f"{f}.csv").exists()
        assert REQUIRED[f] <= set(_header(tmp_path, f)), f


def test_deterministic(tmp_path):
    a = generate_dataset(tmp_path / "a", customers=60, seed=1)
    b = generate_dataset(tmp_path / "b", customers=60, seed=1)
    for f in FILES:
        assert (a / f"{f}.csv").read_bytes() == (b / f"{f}.csv").read_bytes(), f


def test_golden_customers_present(tmp_path):
    generate_dataset(tmp_path, customers=60, seed=1)
    ids = {r["customer_id"] for r in _rows(tmp_path, "customers")}
    assert set(GOLDEN_CUSTOMERS) <= ids


def test_cus_000123_usage_matches_spec(tmp_path):
    generate_dataset(tmp_path, customers=60, seed=1)
    mb = [float(r["data_mb"]) for r in _rows(tmp_path, "usage_daily")
          if r["customer_id"] == "CUS-000123" and "2026-11-21" <= r["date"] <= "2026-12-06"]
    assert len(mb) == 16 and sum(mb) / 1024 == pytest.approx(97.5, abs=0.5)
    last14 = mb[-14:]
    assert sum(last14) / 14 / 1024 == pytest.approx(6.0, abs=0.1)


def test_scenario_mix():
    people = [c for c in build_customers(500, seed=42) if c.customer_id not in GOLDEN_CUSTOMERS]
    counts = Counter(c.scenario for c in people)
    for scenario, share in SCENARIO_SHARES.items():
        assert abs(counts[scenario] / len(people) - share) <= 0.05, scenario


def test_live_pack_has_two_bad_rows(tmp_path):
    generate_live_pack(tmp_path)
    usage = _rows(tmp_path, "usage_daily")
    assert sum(1 for r in usage if float(r["data_mb"]) < 0) == 1
    assert sum(1 for r in usage if r["customer_id"] == "CUS-999999") == 1
    assert len(_validate(tmp_path)) == 2


# ---------------- extra tests ----------------

def test_seed_dataset_imports_cleanly_and_fast(seed500):
    d, seconds = seed500
    assert _validate(d) == []
    assert seconds < 10
    assert len(_rows(d, "customers")) == 500


def test_every_row_is_synthetic_and_flagged(seed500):
    d, _ = seed500
    assert all(r["is_synthetic"] == "true" for r in _rows(d, "customers"))
    offers = _rows(d, "competitor_offers")
    assert len(offers) == 12 and Counter(r["provider"] for r in offers) == {p: 3 for p in PROVIDERS}
    assert all(r["source_url"] == f"https://example.com/synthetic/{r['offer_id']}" for r in offers)


def test_usage_given_in_mb_with_90_days(seed500):
    d, _ = seed500
    usage = _rows(d, "usage_daily")
    assert all(r["data_mb"] and not r["data_gb"] for r in usage)
    days = Counter(r["customer_id"] for r in usage)
    assert days["CUS-000245"] == 90 and days["CUS-000404"] == 12
    assert max(r["date"] for r in usage) == "2026-12-06"


def test_region_text_mix(seed500):
    d, _ = seed500
    regions = [r["region"] for r in _rows(d, "customers")]
    arabic = sum(1 for r in regions if any("؀" <= ch <= "ۿ" for ch in r)) / len(regions)
    ids = sum(1 for r in regions if r.islower() and r.isascii()) / len(regions)
    assert 0.12 <= arabic <= 0.30 and 0.04 <= ids <= 0.18


def test_feedback_share_and_masking_cases(seed500):
    d, _ = seed500
    fb = _rows(d, "feedback")
    with_fb = {r["customer_id"] for r in fb}
    assert 0.22 <= len(with_fb) / 500 <= 0.38
    assert any("0551234567" in r["text"] for r in fb)  # exercises PII masking in #14
    assert next(r for r in fb if r["customer_id"] == "CUS-000123")["text"] == "الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات"


def test_golden_addons_and_billing(seed500):
    d, _ = seed500
    addons = [r for r in _rows(d, "addons") if r["customer_id"] == "CUS-000123"]
    assert [r["purchased_at"] for r in addons] == ["2026-10-15", "2026-11-15"]
    bills = [r for r in _rows(d, "billing") if r["customer_id"] == "CUS-000123"]
    assert [r["addon_charge_sar"] for r in bills] == ["0", "30", "30"]


def test_golden_competitor_offer_is_cheapest_fitting_for_cus_000310(seed500):
    d, _ = seed500
    offers = {r["offer_id"]: r for r in _rows(d, "competitor_offers")}
    o = offers["OFR-C-0042"]
    assert (o["provider"], o["monthly_price_sar"], o["data_allowance_gb"]) == ("mvno_other", "75", "120")
    fitting_cheaper = [r for r in offers.values()
                       if r["data_allowance_gb"] and float(r["data_allowance_gb"]) >= 37 and float(r["monthly_price_sar"]) <= 80]
    assert min(fitting_cheaper, key=lambda r: float(r["monthly_price_sar"]))["offer_id"] == "OFR-C-0042"


def test_live_pack_shape(tmp_path):
    generate_live_pack(tmp_path)
    customers = _rows(tmp_path, "customers")
    assert [r["customer_id"] for r in customers][:2] == list(GOLDEN_LIVE)
    assert len(customers) == 25
    arabic = [r for r in customers if any("؀" <= ch <= "ۿ" for ch in r["region"])]
    assert [r["customer_id"] for r in arabic] == ["CUS-900003"]


def test_expected_segments_cover_all_codes():
    assert set(EXPECTED_SEGMENT) == set(SCENARIO_SHARES)
    assert set(EXPECTED_SEGMENT.values()) == set(SegmentCode)
    assert set(GOLDEN_EXPECTATIONS) == set(GOLDEN_CUSTOMERS)


def test_cli(tmp_path, capsys):
    main(["--out", str(tmp_path / "seed"), "--customers", "30", "--seed", "3"])
    main(["--live-pack", "--out", str(tmp_path / "live")])
    assert (tmp_path / "seed" / "customers.csv").exists() and (tmp_path / "live" / "usage_daily.csv").exists()
