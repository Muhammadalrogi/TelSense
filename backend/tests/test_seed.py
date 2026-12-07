import time

import pytest
from telsense_ai.config import load_policy

from app.services import seed
from app.tables import CustomerRow, PlanRow, RecommendationRow, UserRow


@pytest.fixture
def seed_source(monkeypatch, sample_parsed):
    monkeypatch.setattr(seed, "_load_seed_import", lambda as_of: sample_parsed)
    return sample_parsed


def test_ensure_demo_users(db_session):
    seed.ensure_demo_users(db_session, load_policy())
    seed.ensure_demo_users(db_session, load_policy())
    admin, emp = (
        db_session.get(UserRow, "USR-0001"),
        db_session.get(UserRow, "USR-0002"),
    )
    assert db_session.query(UserRow).count() == 2
    assert admin.role == "admin" and admin.approval_limit_sar is None
    assert emp.role == "employee" and emp.approval_limit_sar == 50


def test_seed_if_empty_idempotent(db_session, seed_source):
    assert seed.seed_if_empty(db_session) is True
    n = db_session.query(CustomerRow).count()
    assert n == 3
    assert (
        seed.seed_if_empty(db_session) is False
        and db_session.query(CustomerRow).count() == n
    )


def test_seed_skips_without_import_reader(db_session, monkeypatch, caplog):
    monkeypatch.setattr(seed, "_load_seed_import", lambda as_of: None)
    assert seed.seed_if_empty(db_session) is False
    assert (
        db_session.query(CustomerRow).count() == 0
        and db_session.query(UserRow).count() == 2
    )


def test_reset_demo(db_session, seed_source):
    seed.seed_if_empty(db_session)
    first = {r.id for r in db_session.query(RecommendationRow)}
    out = seed.reset_demo(db_session)
    assert out == {"status": "ok", "customers": 3, "recommendations": 3}
    assert first.isdisjoint({r.id for r in db_session.query(RecommendationRow)})
    assert (
        db_session.query(UserRow).count() == 2
        and db_session.query(PlanRow).count() == 4
    )


def test_reset_endpoint(client, seed_source, admin_headers):
    r = client.post("/api/admin/demo/reset", headers=admin_headers)
    assert r.status_code == 200 and r.json()["customers"] == 3


def test_boot_seeds_when_enabled(tmp_path, monkeypatch, sample_parsed):
    from fastapi.testclient import TestClient

    from app import db
    from app.main import create_app
    from app.settings import get_settings

    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{(tmp_path / 'boot.db').as_posix()}")
    monkeypatch.setenv("SEED_ON_BOOT", "true")
    monkeypatch.setattr(seed, "_load_seed_import", lambda as_of: sample_parsed)
    get_settings.cache_clear()
    db.configure(get_settings().database_url)
    with TestClient(create_app()):
        pass
    with db.SessionLocal() as s:
        assert s.query(CustomerRow).count() == 3
    get_settings.cache_clear()


def test_seed_performance(db_session):
    gen = pytest.importorskip(
        "telsense_ai.synthetic.generate", reason="needs #C2 generator"
    )
    reader = pytest.importorskip("telsense_ai.s1.reader", reason="needs #A1 reader")
    import tempfile
    from pathlib import Path

    from app.services.orchestrator import run_import, start_import_job

    with tempfile.TemporaryDirectory() as tmp:
        gen.generate_dataset(Path(tmp), customers=50, seed=42)
        parsed = reader.read_import(Path(tmp))
    started = time.perf_counter()
    job = start_import_job(db_session, parsed, "perf")
    run_import(db_session, parsed, job.id, load_policy().as_of_date, load_policy())
    assert time.perf_counter() - started < 10
