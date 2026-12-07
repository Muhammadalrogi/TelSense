import io
import zipfile
from pathlib import Path

import pytest

from tests.conftest import SAMPLE_IMPORT_DIR

SAMPLE_ZIP = SAMPLE_IMPORT_DIR.parent / "import-sample.zip"


def _zip_bytes(entries: dict[str, bytes | str]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for name, data in entries.items():
            zf.writestr(name, data)
    return buf.getvalue()


def _sample_entries() -> dict[str, bytes]:
    return {p.name: p.read_bytes() for p in sorted(SAMPLE_IMPORT_DIR.glob("*.csv"))}


def _post_zip(client, headers, data: bytes, name="pack.zip"):
    return client.post(
        "/api/imports",
        files=[("files", (name, data, "application/zip"))],
        headers=headers,
    )


def test_upload_sample_zip_runs_pipeline(client, employee_headers):
    with open(SAMPLE_ZIP, "rb") as f:
        r = client.post(
            "/api/imports",
            files=[("files", ("import-sample.zip", f, "application/zip"))],
            headers=employee_headers,
        )
    assert r.status_code == 202
    body = r.json()
    assert body["createdBy"] == "USR-0002"
    assert set(body) == {
        "id",
        "status",
        "filesReceived",
        "rowsTotal",
        "rowsRejected",
        "errors",
        "customersImported",
        "customersAnalyzed",
        "startedAt",
        "finishedAt",
        "createdBy",
    }
    j = client.get(f"/api/imports/{body['id']}", headers=employee_headers).json()
    assert j["status"] == "completed"
    assert j["customersAnalyzed"] == 3
    assert j["rowsRejected"] == 0
    assert j["finishedAt"] is not None


def test_upload_csv_files(client, employee_headers):
    files = [
        ("files", (p.name, p.read_bytes(), "text/csv"))
        for p in sorted(SAMPLE_IMPORT_DIR.glob("*.csv"))
    ]
    assert len(files) == 8
    r = client.post("/api/imports", files=files, headers=employee_headers)
    assert r.status_code == 202
    j = client.get(f"/api/imports/{r.json()['id']}", headers=employee_headers).json()
    assert j["status"] == "completed"
    assert j["customersAnalyzed"] == 3


def test_missing_required_file(client, employee_headers):
    entries = _sample_entries()
    del entries["usage_daily.csv"]
    r = _post_zip(client, employee_headers, _zip_bytes(entries))
    assert r.status_code == 400
    err = r.json()["error"]
    assert err["code"] == "import_format_error"
    assert "usage_daily.csv" in err["message"]["en"]
    jobs = client.get("/api/imports", headers=employee_headers).json()
    assert jobs["items"][0]["status"] == "failed"
    assert jobs["items"][0]["errors"][0]["file"] == "usage_daily.csv"


def test_bad_rows_reported(client, employee_headers):
    entries = _sample_entries()
    # two bad rows (as in the live pack): a negative data_mb and an unknown customer
    entries["usage_daily.csv"] += (
        b"CUS-000123,2026-12-01,-5,,0,0,0\nCUS-999999,2026-12-01,100,,0,0,0\n"
    )
    r = _post_zip(client, employee_headers, _zip_bytes(entries))
    assert r.status_code == 202
    j = client.get(f"/api/imports/{r.json()['id']}", headers=employee_headers).json()
    assert j["status"] == "completed"
    assert j["rowsRejected"] == 2
    assert {e["file"] for e in j["errors"]} == {"usage_daily.csv"}
    assert all(e["reason"] for e in j["errors"])


def test_zip_slip_rejected(client, employee_headers):
    entries = _sample_entries()
    entries["../evil.csv"] = b"a,b\n1,2\n"
    r = _post_zip(client, employee_headers, _zip_bytes(entries))
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


def test_absolute_path_rejected(client, employee_headers):
    r = _post_zip(client, employee_headers, _zip_bytes({"/etc/evil.csv": b"a\n"}))
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


def test_wrong_extension_rejected(client, employee_headers):
    r = client.post(
        "/api/imports",
        files=[("files", ("notes.txt", b"hi", "text/plain"))],
        headers=employee_headers,
    )
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


def test_not_a_zip_rejected(client, employee_headers):
    r = _post_zip(client, employee_headers, b"not a zip")
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


def test_size_limit(client, employee_headers, monkeypatch):
    from app.services import imports as svc

    monkeypatch.setattr(svc, "MAX_UPLOAD_BYTES", 100)
    r = client.post(
        "/api/imports",
        files=[("files", ("customers.csv", b"x" * 500, "text/csv"))],
        headers=employee_headers,
    )
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


def test_requires_auth(client):
    assert client.post("/api/imports").status_code == 401
    assert client.get("/api/data-sources").status_code == 401


def test_get_import_404_and_list(client, employee_headers):
    r = client.get("/api/imports/IMP-NOPE", headers=employee_headers)
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"
    page = client.get("/api/imports?pageSize=5", headers=employee_headers).json()
    assert set(page) == {"items", "total", "page", "pageSize"}


def test_temp_dir_cleaned_up(client, employee_headers, tmp_path, monkeypatch):
    import tempfile

    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))
    with open(SAMPLE_ZIP, "rb") as f:
        _post_zip(client, employee_headers, f.read())
    assert not list(Path(tmp_path).glob("telsense-upload-*"))


def test_data_sources(client, employee_headers):
    with open(SAMPLE_ZIP, "rb") as f:
        assert _post_zip(client, employee_headers, f.read()).status_code == 202
    ds = client.get("/api/data-sources", headers=employee_headers).json()
    by_name = {s["name"]: s for s in ds["sources"]}
    assert list(by_name) == [
        "customers",
        "subscriptions",
        "usage_daily",
        "billing",
        "addons",
        "feedback",
        "plans",
        "competitor_offers",
    ]
    assert by_name["customers"]["records"] >= 3
    assert by_name["usage_daily"]["records"] > 0
    assert by_name["plans"]["records"] > 0
    assert by_name["customers"]["lastImportedAt"] is not None
    assert 0 <= ds["avgCompletenessPct"] <= 100
    assert all(0 <= s["completenessPct"] <= 100 for s in ds["sources"])


@pytest.mark.parametrize("path", ["/api/data-sources"])
def test_data_sources_empty_db(client, employee_headers, path):
    ds = client.get(path, headers=employee_headers).json()
    assert ds["sources"][0]["records"] == 0
    assert ds["sources"][0]["lastImportedAt"] is None
