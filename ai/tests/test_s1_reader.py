import time
import zipfile
from datetime import date
from pathlib import Path

import pytest

from telsense_ai.s1.reader import ImportFormatError, read_import
from tests.conftest import SAMPLE_DIR, SAMPLE_ZIP, write_import

CUSTOMERS_HEADER = (
    "customer_id,region,city,tenure_months,current_provider,previous_provider,ported_in,"
    "preferred_language,consent_sms,consent_email,consent_app_push,is_synthetic\n"
)


def _usage_with(*extra_rows: str) -> str:
    return (SAMPLE_DIR / "usage_daily.csv").read_text(encoding="utf-8") + "".join(
        r + "\n" for r in extra_rows
    )


def test_reads_sample_zip():
    r = read_import(SAMPLE_ZIP)
    assert (
        len(r.bundles) == 3 and r.rows_rejected == 0 and any(b.customer_id == "CUS-000123" for b in r.bundles)
    )
    assert len(r.catalog.plans) == 7 and len(r.catalog.competitor_offers) == 2
    assert sorted(r.files_received) == sorted(p.name for p in SAMPLE_DIR.glob("*.csv"))


def test_sample_dir_matches_zip():
    a, b = read_import(SAMPLE_DIR), read_import(SAMPLE_ZIP)
    assert a.model_dump() == b.model_dump()


def test_rows_total_counts_all_data_rows(sample_import):
    expected = sum(
        len(p.read_text(encoding="utf-8").strip().splitlines()) - 1 for p in SAMPLE_DIR.glob("*.csv")
    )
    assert sample_import.rows_total == expected and sample_import.errors == []


def test_bundle_fields(sample_import):
    b = next(x for x in sample_import.bundles if x.customer_id == "CUS-000404")
    assert b.region == "Qassim" and b.ported_in is True and b.previous_provider == "zain"
    assert b.preferred_language == "en" and b.plan_id == "PLN-025" and b.cycle_start_day == 25
    assert len(b.usage) == 12 and b.is_synthetic is True
    c = next(x for x in sample_import.bundles if x.customer_id == "CUS-000123")
    assert len(c.addons) == 2 and len(c.billing) == 3 and c.feedback[0].type == "complaint"
    unl = next(p for p in sample_import.catalog.plans if p.id == "PLN-UNL")
    assert unl.data_allowance_gb is None and unl.benefits[0].ar == "مكالمات محلية بلا حدود"


def test_feedback_masked_on_import(sample_import):
    b = next(x for x in sample_import.bundles if x.customer_id == "CUS-000404")
    assert "0500000000" not in b.feedback[0].text and "[PHONE]" in b.feedback[0].text


def test_bom_arabic_crlf(tmp_path):
    customers = CUSTOMERS_HEADER + "CUS-000123,الرياض,Riyadh,26,self,,false,ar,true,true,false,true\n"
    subs = "customer_id,plan_id,start_date,cycle_start_day,status\nCUS-000123,PLN-150,2024-10-21,21,active\n"
    usage = "customer_id,date,data_mb,data_gb\nCUS-000123,2026-11-21,5120,\n"
    write_import(tmp_path, {"customers.csv": "﻿" + customers}, newline="\r\n")
    for name, content in {"subscriptions.csv": subs, "usage_daily.csv": usage}.items():
        (tmp_path / name).write_text(content.replace("\n", "\r\n"), encoding="utf-8-sig", newline="")
    for optional in ("billing.csv", "addons.csv", "feedback.csv"):
        (tmp_path / optional).unlink()
    r = read_import(tmp_path)
    assert r.bundles[0].region == "الرياض" and r.rows_rejected == 0


def test_headers_case_and_spaces_and_column_order(tmp_path):
    subs = (
        " Plan_ID , CUSTOMER_ID ,cycle_start_day,start_date, Extra\nPLN-150,CUS-000123,21,2024-10-21,x\n"
        "PLN-100,CUS-000245,5,2023-08-05,x\nPLN-025,CUS-000404,25,2026-11-25,x\n"
    )
    r = read_import(write_import(tmp_path, {"subscriptions.csv": subs}))
    assert r.rows_rejected == 0 and {b.plan_id for b in r.bundles} == {"PLN-150", "PLN-100", "PLN-025"}


def test_missing_required_file(tmp_path):
    write_import(tmp_path, {"usage_daily.csv": None})
    with pytest.raises(ImportFormatError) as e:
        read_import(tmp_path)
    assert e.value.file == "usage_daily.csv" and e.value.code == "import_format_error"
    assert e.value.message.ar and e.value.message.en


def test_missing_required_column(tmp_path):
    write_import(tmp_path, {"plans.csv": "plan_id,name_en\nPLN-150,Data 150\n"})
    with pytest.raises(ImportFormatError) as e:
        read_import(tmp_path)
    assert e.value.file == "plans.csv" and e.value.column == "monthly_price_sar"


def test_usage_needs_mb_or_gb_column(tmp_path):
    write_import(tmp_path, {"usage_daily.csv": "customer_id,date,voice_minutes\nCUS-000123,2026-11-21,3\n"})
    with pytest.raises(ImportFormatError) as e:
        read_import(tmp_path)
    assert e.value.file == "usage_daily.csv" and "data_mb" in e.value.column


def test_missing_optional_file_is_fine(tmp_path):
    r = read_import(write_import(tmp_path, {"feedback.csv": None, "competitor_offers.csv": None}))
    assert len(r.bundles) == 3 and r.catalog.competitor_offers == [] and r.rows_rejected == 0


def test_bad_rows_are_skipped_and_reported(tmp_path):
    usage = _usage_with("CUS-000123,2026-12-06,-5,,1,0,0", "CUS-999999,2026-12-06,100,,1,0,0")
    r = read_import(write_import(tmp_path, {"usage_daily.csv": usage}))
    assert r.rows_rejected == 2 and {e.file for e in r.errors} == {"usage_daily.csv"}
    lines = (tmp_path / "usage_daily.csv").read_text(encoding="utf-8").splitlines()
    assert sorted(e.row for e in r.errors) == [len(lines) - 1, len(lines)]  # 1-based incl. header
    assert {e.column for e in r.errors} == {"data_mb", "customer_id"}


@pytest.mark.parametrize(
    "row,column",
    [
        ("CUS-000123,2026-13-01,100,,1,0,0", "date"),
        ("CUS-000123,2026-12-01,abc,,1,0,0", "data_mb"),
        ("CUS-000123,2026-12-01,,,1,0,0", "data_mb"),
        ("CUS-000123,2026-12-01,100,,-1,0,0", "voice_minutes"),
    ],
)
def test_bad_usage_values(tmp_path, row, column):
    r = read_import(write_import(tmp_path, {"usage_daily.csv": _usage_with(row)}))
    assert r.rows_rejected == 1 and r.errors[0].column == column and r.errors[0].reason


def test_unknown_region_and_plan_rejected(tmp_path):
    customers = (SAMPLE_DIR / "customers.csv").read_text(
        encoding="utf-8"
    ) + "CUS-000777,Atlantis,X,3,self,,,ar,true,true,true,true\n"
    subs = (SAMPLE_DIR / "subscriptions.csv").read_text(
        encoding="utf-8"
    ) + "CUS-000245,PLN-999,2023-08-05,5,active\n"
    r = read_import(write_import(tmp_path, {"customers.csv": customers, "subscriptions.csv": subs}))
    reasons = {(e.file, e.column) for e in r.errors}
    assert ("customers.csv", "region") in reasons and ("subscriptions.csv", "plan_id") in reasons
    assert {b.customer_id for b in r.bundles} == {"CUS-000123", "CUS-000245", "CUS-000404"}
    assert next(b for b in r.bundles if b.customer_id == "CUS-000245").plan_id == "PLN-100"


def test_customer_without_subscription_not_imported(tmp_path):
    subs = "customer_id,plan_id,start_date,cycle_start_day\nCUS-000123,PLN-150,2024-10-21,21\n"
    r = read_import(write_import(tmp_path, {"subscriptions.csv": subs}))
    assert [b.customer_id for b in r.bundles] == ["CUS-000123"]
    assert any(e.file == "customers.csv" and "subscription" in e.reason for e in r.errors)


def test_duplicate_usage_last_wins_with_warning(tmp_path):
    r = read_import(
        write_import(tmp_path, {"usage_daily.csv": _usage_with("CUS-000404,2026-12-06,999,,0,0,0")})
    )
    b = next(x for x in r.bundles if x.customer_id == "CUS-000404")
    assert len(b.usage) == 12 and next(u for u in b.usage if u.date == date(2026, 12, 6)).data_mb == 999
    assert r.rows_rejected == 0 and any(w.file == "usage_daily.csv" for w in r.warnings)


def test_booleans_and_defaults(tmp_path):
    customers = (
        CUSTOMERS_HEADER.replace(",current_provider", "")
        .replace(",preferred_language", "")
        .replace("customer_id,region", "customer_id,region")
    )
    customers = (
        "customer_id,region,tenure_months,consent_sms,consent_email\n"
        "CUS-000123,riyadh,26,YES,0\nCUS-000245,Makkah,40,no,1\nCUS-000404,القصيم,1,,\n"
    )
    r = read_import(write_import(tmp_path, {"customers.csv": customers}))
    b = {x.customer_id: x for x in r.bundles}
    assert b["CUS-000123"].consent.sms is True and b["CUS-000123"].consent.email is False
    assert b["CUS-000404"].consent.sms is False and b["CUS-000404"].preferred_language == "ar"
    assert b["CUS-000123"].current_provider == "self" and b["CUS-000123"].is_synthetic is False


def test_bad_boolean_rejected(tmp_path):
    customers = (
        "customer_id,region,tenure_months,consent_sms\nCUS-000123,riyadh,26,maybe\n"
        "CUS-000245,Makkah,40,no\nCUS-000404,Qassim,1,no\n"
    )
    r = read_import(write_import(tmp_path, {"customers.csv": customers}))
    assert any(e.column == "consent_sms" for e in r.errors) and "CUS-000123" not in {
        b.customer_id for b in r.bundles
    }


def test_unknown_file_is_warning(tmp_path):
    write_import(tmp_path)
    (tmp_path / "notes.csv").write_text("a,b\n1,2\n", encoding="utf-8")
    r = read_import(tmp_path)
    assert any(w.file == "notes.csv" for w in r.warnings) and r.rows_rejected == 0


def test_zip_slip_rejected(tmp_path):
    z = tmp_path / "evil.zip"
    with zipfile.ZipFile(z, "w") as f:
        for p in SAMPLE_DIR.glob("*.csv"):
            f.write(p, arcname=p.name)
        f.writestr("../evil.csv", "x\n")
    with pytest.raises(ImportFormatError):
        read_import(z)
    assert not (tmp_path.parent / "evil.csv").exists()


def test_not_a_zip(tmp_path):
    bad = tmp_path / "x.zip"
    bad.write_bytes(b"not a zip")
    with pytest.raises(ImportFormatError):
        read_import(bad)


def test_non_utf8_file(tmp_path):
    write_import(tmp_path)
    (tmp_path / "customers.csv").write_bytes(
        CUSTOMERS_HEADER.encode() + "CUS-1,الرياض,x,1\n".encode("cp1256")
    )
    with pytest.raises(ImportFormatError) as e:
        read_import(tmp_path)
    assert e.value.file == "customers.csv"


def test_competitor_offer_validation(tmp_path):
    offers = (
        (SAMPLE_DIR / "competitor_offers.csv").read_text(encoding="utf-8")
        + "OFR-C-0099,self,Sample — bad,10,5,,,,https://example.com/x,2026-12-01T09:00:00Z,true\n"
        "OFR-C-0100,stc,Sample — no url,10,5,,,,,2026-12-01T09:00:00Z,true\n"
    )
    r = read_import(write_import(tmp_path, {"competitor_offers.csv": offers}))
    assert len(r.catalog.competitor_offers) == 2 and r.rows_rejected == 2
    assert {e.column for e in r.errors} == {"provider", "source_url"}


def test_reads_500_customers_fast(tmp_path):
    """~45k usage rows (500 customers x 90 days) must parse in < 5 s (acceptance criterion)."""
    lines = ["customer_id,date,data_mb,data_gb,voice_minutes,sms_count,roaming_data_mb"]
    cust = [CUSTOMERS_HEADER.strip()]
    subs = ["customer_id,plan_id,start_date,cycle_start_day,status"]
    for i in range(500):
        cid = f"CUS-{i:06d}"
        cust.append(f"{cid},Riyadh,Riyadh,12,self,,false,ar,true,true,true,true")
        subs.append(f"{cid},PLN-100,2025-01-05,5,active")
        lines += [f"{cid},2026-{9 + d // 31:02d}-{d % 28 + 1:02d},700,,10,1,0" for d in range(90)]
    write_import(
        tmp_path,
        {
            "customers.csv": "\n".join(cust) + "\n",
            "subscriptions.csv": "\n".join(subs) + "\n",
            "usage_daily.csv": "\n".join(lines) + "\n",
            "billing.csv": None,
            "addons.csv": None,
            "feedback.csv": None,
        },
    )
    started = time.perf_counter()
    r = read_import(Path(tmp_path))
    assert len(r.bundles) == 500 and time.perf_counter() - started < 5
