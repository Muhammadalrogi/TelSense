from datetime import UTC, datetime, timedelta

import jwt

from app.auth import can_approve
from app.tables import UserRow

admin_user = UserRow(
    id="USR-0001", name="A", email="a@x", role="admin", approval_limit_sar=None
)
employee_user = UserRow(
    id="USR-0002", name="E", email="e@x", role="employee", approval_limit_sar=50
)


def test_demo_login_and_me(client, users):
    t = client.post("/api/auth/demo-login", json={"role": "employee"}).json()
    assert t["user"]["role"] == "employee" and t["user"]["approvalLimitSar"] == 50
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {t['token']}"})
    assert me.json()["id"] == "USR-0002"


def test_admin_login(client, users):
    u = client.post("/api/auth/demo-login", json={"role": "admin"}).json()["user"]
    assert u == {
        "id": "USR-0001",
        "name": "Demo Admin",
        "role": "admin",
        "approvalLimitSar": None,
    }


def test_unknown_role_is_422(client, users):
    assert client.post("/api/auth/demo-login", json={"role": "root"}).status_code == 422


def test_protected_without_token(client):
    # Every non-public router is mounted with Depends(current_user); #B7 adds GET /api/customers.
    r = client.post("/api/admin/demo/reset")
    assert r.status_code == 401 and r.json()["error"]["code"] == "unauthorized"


def test_me_without_token(client):
    assert client.get("/api/auth/me").status_code == 401


def test_bad_and_expired_tokens(client, users):
    bad = client.get("/api/auth/me", headers={"Authorization": "Bearer nope"})
    assert bad.status_code == 401
    old = jwt.encode(
        {
            "sub": "USR-0001",
            "role": "admin",
            "exp": datetime.now(UTC) - timedelta(minutes=1),
        },
        "dev-only-change-me",
        algorithm="HS256",
    )
    assert (
        client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {old}"}
        ).status_code
        == 401
    )


def test_health_is_public(client):
    assert client.get("/api/health").status_code == 200


def test_reset_admin_only(client, employee_headers, admin_headers):
    r = client.post("/api/admin/demo/reset", headers=employee_headers)
    assert r.status_code == 403 and r.json()["error"]["code"] == "forbidden"


def test_can_approve():
    assert can_approve(admin_user, 1000)
    assert can_approve(employee_user, 50)
    assert not can_approve(employee_user, 50.01)


def test_seeded_db_fixture(seeded_db):
    from app import db
    from app.tables import CustomerRow

    with db.SessionLocal() as s:
        segs = {c.id: c.segment for c in s.query(CustomerRow)}
    assert segs == {
        "CUS-000123": "upgrade_required",
        "CUS-000245": "downgrade_opportunity",
        "CUS-000404": "insufficient_data",
    }
