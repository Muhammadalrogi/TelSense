from app.errors import ApiError
from fastapi import APIRouter
from pydantic import BaseModel


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert (
        body["status"] == "ok"
        and body["asOfDate"] == "2026-12-07"
        and body["llmMode"] == "off"
    )
    assert body["db"] == "ok" and body["version"] == "0.2.0"


def test_health_reports_db_error(client, monkeypatch):
    from app.api import health

    monkeypatch.setattr(health, "db_ok", lambda: False)
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["db"] == "error"


def test_unknown_route_is_404(client):
    assert client.get("/api/does-not-exist").status_code == 404


def _router() -> APIRouter:
    router = APIRouter()

    class Body(BaseModel):
        n: int

    @router.get("/_test/conflict")
    def conflict():
        raise ApiError(409, "invalid_transition", "x", "س")

    @router.get("/_test/boom")
    def boom():
        raise RuntimeError("secret internals")

    @router.post("/_test/validate")
    def validate(body: Body):
        return body

    return router


def test_api_error_shape(app, client):
    app.include_router(_router(), prefix="/api")
    r = client.get("/api/_test/conflict")
    assert r.status_code == 409
    assert r.json() == {
        "error": {"code": "invalid_transition", "message": {"ar": "س", "en": "x"}}
    }


def test_validation_error_shape(app, client):
    app.include_router(_router(), prefix="/api")
    r = client.post("/api/_test/validate", json={"n": "not-a-number"})
    assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error"


def test_unhandled_error_does_not_leak(app, client):
    app.include_router(_router(), prefix="/api")
    r = client.get("/api/_test/boom")
    assert r.status_code == 500 and r.json()["error"]["code"] == "internal_error"
    assert "secret internals" not in r.text


def test_cors_allows_configured_origin(client):
    r = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert r.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_origin_list_parsing(monkeypatch):
    from app.settings import Settings

    s = Settings(cors_origins=" https://a.vercel.app , http://localhost:5173 ,")
    assert s.cors_origin_list == ["https://a.vercel.app", "http://localhost:5173"]


def test_docs_load(client):
    assert client.get("/docs").status_code == 200
