from sqlalchemy import select

from app import db as appdb
from app.tables import AuditLogRow, CustomerRow, RecommendationRow


def recs(client, customer_id, headers):
    r = client.get(
        f"/api/recommendations?customerId={customer_id}&status=pending", headers=headers
    )
    assert r.status_code == 200
    return r.json()["items"]


def within_limit_rec(client, headers, limit=50):
    items = client.get("/api/recommendations?pageSize=100", headers=headers).json()[
        "items"
    ]
    return next(
        r for r in items if r["status"] == "pending" and r["approvalValueSar"] <= limit
    )


def over_limit_rec(client, headers, limit=50):
    items = client.get("/api/recommendations?pageSize=100", headers=headers).json()[
        "items"
    ]
    return next(
        r for r in items if r["status"] == "pending" and r["approvalValueSar"] > limit
    )


def approve(client, rec_id, headers, **body):
    return client.post(
        f"/api/recommendations/{rec_id}/approve", json=body, headers=headers
    )


def test_employee_approves_within_limit(client, seeded_db, employee_headers):
    rec = within_limit_rec(client, employee_headers)
    r = approve(client, rec["id"], employee_headers)
    assert r.status_code == 200
    assert r.json()["recommendation"]["status"] == "approved"
    n = r.json()["notification"]
    assert n["status"] == "scheduled" and n["isSimulated"] is True and n["message"]


def test_employee_over_limit_escalates(
    client, seeded_db, employee_headers, admin_headers
):
    rec = over_limit_rec(client, employee_headers)
    r = approve(client, rec["id"], employee_headers)
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "exceeds_approval_limit"
    got = client.get(f"/api/recommendations/{rec['id']}", headers=admin_headers).json()
    assert got["status"] == "escalated"
    assert approve(client, rec["id"], employee_headers).status_code == 409
    assert approve(client, rec["id"], admin_headers).status_code == 200


def test_double_approve_conflict(client, seeded_db, employee_headers):
    rec = within_limit_rec(client, employee_headers)
    assert approve(client, rec["id"], employee_headers).status_code == 200
    r2 = approve(client, rec["id"], employee_headers)
    assert r2.status_code == 409
    assert r2.json()["error"]["code"] == "invalid_transition"


def test_unknown_recommendation_404(client, seeded_db, employee_headers):
    assert approve(client, "REC-NOPE0000", employee_headers).status_code == 404


def test_reject_requires_reason(client, seeded_db, employee_headers):
    rec = within_limit_rec(client, employee_headers)
    url = f"/api/recommendations/{rec['id']}/reject"
    assert (
        client.post(url, json={"reason": ""}, headers=employee_headers).status_code
        == 422
    )
    assert client.post(url, json={}, headers=employee_headers).status_code == 422
    r = client.post(url, json={"reason": "not suitable"}, headers=employee_headers)
    assert r.status_code == 200 and r.json()["status"] == "rejected"


def test_escalate_employee_only(client, seeded_db, employee_headers, admin_headers):
    rec = within_limit_rec(client, employee_headers)
    url = f"/api/recommendations/{rec['id']}/escalate"
    assert client.post(url, json={}, headers=admin_headers).status_code == 403
    r = client.post(url, json={"note": "unsure"}, headers=employee_headers)
    assert r.status_code == 200 and r.json()["status"] == "escalated"
    # employee cannot reject an escalated one, admin can
    rj = f"/api/recommendations/{rec['id']}/reject"
    assert (
        client.post(rj, json={"reason": "x"}, headers=employee_headers).status_code
        == 409
    )
    assert (
        client.post(rj, json={"reason": "x"}, headers=admin_headers).status_code == 200
    )


def _discountable(client, headers):
    items = client.get("/api/recommendations?pageSize=100", headers=headers).json()[
        "items"
    ]
    return next(r for r in items if r["status"] == "pending" and r.get("offer"))


def test_modify_reestimates(client, seeded_db, employee_headers):
    rec = _discountable(client, employee_headers)
    url = f"/api/recommendations/{rec['id']}/modify"
    r = client.post(
        url,
        json={"discountPct": 10, "note": "loyal customer"},
        headers=employee_headers,
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] == "modified"
    assert body["offer"]["discountPct"] == 10
    assert body["estimatedBusinessImpact"]["isEstimate"] is True
    # the column used for approval limits is kept in sync with the JSON
    with appdb.SessionLocal() as s:
        row = s.get(RecommendationRow, rec["id"])
        assert row.approval_value_sar == body["approvalValueSar"]
        assert row.status == "modified"


def test_modify_validation(client, seeded_db, employee_headers):
    rec = _discountable(client, employee_headers)
    url = f"/api/recommendations/{rec['id']}/modify"
    over = client.post(
        url, json={"discountPct": 95, "note": "x"}, headers=employee_headers
    )
    assert over.status_code == 422
    assert (
        client.post(url, json={"discountPct": 5}, headers=employee_headers).status_code
        == 422
    )


def test_modified_can_be_approved_then_not_modified_again(
    client, seeded_db, employee_headers, admin_headers
):
    rec = _discountable(client, employee_headers)
    url = f"/api/recommendations/{rec['id']}/modify"
    assert (
        client.post(
            url, json={"discountPct": 5, "note": "x"}, headers=admin_headers
        ).status_code
        == 200
    )
    again = client.post(
        url, json={"discountPct": 6, "note": "x"}, headers=admin_headers
    )
    assert again.status_code == 409
    assert approve(client, rec["id"], admin_headers).status_code == 200


def _approved_notification(client, headers):
    rec = within_limit_rec(client, headers)
    return rec, approve(client, rec["id"], headers).json()["notification"]


def simulate(client, nid, event, headers):
    return client.post(
        f"/api/notifications/{nid}/simulate", json={"event": event}, headers=headers
    )


def test_notification_lifecycle_and_outcome(client, seeded_db, employee_headers):
    with appdb.SessionLocal() as s:
        plans_before = {c.id: c.plan_id for c in s.scalars(select(CustomerRow))}
    rec, n = _approved_notification(client, employee_headers)
    for event, status in [
        ("send", "sent"),
        ("deliver", "delivered"),
        ("accept", "accepted"),
    ]:
        r = simulate(client, n["id"], event, employee_headers)
        assert r.status_code == 200, r.text
        assert r.json()["status"] == status and r.json()["isSimulated"] is True
    done = r.json()
    assert done["sentAt"] and done["deliveredAt"] and done["respondedAt"]
    got = client.get(
        f"/api/recommendations/{rec['id']}", headers=employee_headers
    ).json()
    assert got["outcome"] == "accepted"
    with appdb.SessionLocal() as s:
        assert {c.id: c.plan_id for c in s.scalars(select(CustomerRow))} == plans_before
    # terminal: nothing further
    assert simulate(client, n["id"], "reject", employee_headers).status_code == 409
    listed = client.get(
        f"/api/notifications?customerId={rec['customerId']}", headers=employee_headers
    ).json()
    assert listed["total"] >= 1


def test_reject_outcome_and_invalid_order(client, seeded_db, employee_headers):
    rec, n = _approved_notification(client, employee_headers)
    bad = simulate(client, n["id"], "deliver", employee_headers)
    assert (
        bad.status_code == 409 and bad.json()["error"]["code"] == "invalid_transition"
    )
    simulate(client, n["id"], "send", employee_headers)
    simulate(client, n["id"], "deliver", employee_headers)
    assert (
        simulate(client, n["id"], "reject", employee_headers).json()["status"]
        == "rejected"
    )
    got = client.get(
        f"/api/recommendations/{rec['id']}", headers=employee_headers
    ).json()
    assert got["outcome"] == "rejected"


def test_frequency_cap(client, seeded_db, employee_headers, admin_headers):
    # cap=2 in policy.yaml: a third 'send' within 30 days for one customer is refused
    items = client.get(
        "/api/recommendations?customerId=CUS-000123&pageSize=100", headers=admin_headers
    ).json()["items"]
    pending = [r for r in items if r["status"] == "pending"]
    assert len(pending) >= 3, "need 3 pending recommendations for CUS-000123"
    notes = [
        approve(client, r["id"], admin_headers).json()["notification"]
        for r in pending[:3]
    ]
    assert all(n is not None for n in notes)
    assert simulate(client, notes[0]["id"], "send", admin_headers).status_code == 200
    assert simulate(client, notes[1]["id"], "send", admin_headers).status_code == 200
    r = simulate(client, notes[2]["id"], "send", admin_headers)
    assert r.status_code == 409 and r.json()["error"]["code"] == "frequency_cap"


def test_no_consent_blocks_send(client, seeded_db, employee_headers):
    rec, n = _approved_notification(client, employee_headers)
    with appdb.SessionLocal() as s:
        c = s.get(CustomerRow, rec["customerId"])
        profile = dict(c.profile)
        profile["consent"] = {"sms": False, "email": False, "appPush": False}
        c.profile = profile
        s.commit()
    r = simulate(client, n["id"], "send", employee_headers)
    assert r.status_code == 409 and r.json()["error"]["code"] == "no_consent"


def test_audit_log_written(client, seeded_db, employee_headers):
    rec = within_limit_rec(client, employee_headers)
    approve(client, rec["id"], employee_headers, note="ok")
    with appdb.SessionLocal() as s:
        rows = list(
            s.scalars(
                select(AuditLogRow).where(
                    AuditLogRow.entity_id == rec["id"], AuditLogRow.action == "approve"
                )
            )
        )
        assert len(rows) == 1 and rows[0].user_id == "USR-0002"
    hist = client.get(
        f"/api/recommendations/{rec['id']}", headers=employee_headers
    ).json()["history"]
    assert hist[-1]["action"] == "approve" and hist[-1]["note"] == "ok"


def test_list_filters(client, seeded_db, employee_headers):
    r = client.get(
        "/api/recommendations?segment=upgrade_required", headers=employee_headers
    )
    assert r.status_code == 200 and r.json()["total"] >= 1
    assert all(i["segment"] == "upgrade_required" for i in r.json()["items"])
    assert client.get("/api/recommendations").status_code == 401
