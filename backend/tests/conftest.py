import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{(tmp_path / 'test.db').as_posix()}")
    monkeypatch.setenv("SEED_ON_BOOT", "false")
    monkeypatch.setenv("AS_OF_DATE", "2026-12-07")
    monkeypatch.setenv("LLM_MODE", "off")
    from app import db
    from app.settings import get_settings

    get_settings.cache_clear()
    db.configure(get_settings().database_url)
    from app.main import create_app

    yield create_app()
    get_settings.cache_clear()


@pytest.fixture
def client(app):
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
