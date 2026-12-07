from app import db
from app.tables import AlertRow, AuditLogRow


def test_alerts_sorted_and_filtered(client, seeded_db, employee_headers):
    items = client.get("/api/alerts?status=open", headers=employee_headers).json()[
        "items"
    ]
    assert items
    sev = [i["severity"] for i in items]
    order = {"high": 0, "medium": 1, "low": 2}
    assert sev == sorted(sev, key=order.get)
    assert all(i["status"] == "open" for i in items)
    cid = items[0]["customerId"]
    only = client.get(f"/api/alerts?customerId={cid}", headers=employee_headers).json()
    assert only["items"] and all(i["customerId"] == cid for i in only["items"])
    assert (
        client.get("/api/alerts?pageSize=101", headers=employee_headers).status_code
        == 422
    )


def test_alert_status_transitions(client, seeded_db, employee_headers):
    a = client.get("/api/alerts", headers=employee_headers).json()["items"][0]
    url = f"/api/alerts/{a['id']}/status"
    r = client.post(url, json={"status": "in_review"}, headers=employee_headers)
    assert r.status_code == 200 and r.json()["status"] == "in_review"
    assert client.post(
        url, json={"status": "open"}, headers=employee_headers
    ).status_code in (409, 422)
    bad = client.post(url, json={"status": "bogus"}, headers=employee_headers)
    assert bad.status_code == 422
    done = client.post(url, json={"status": "actioned"}, headers=employee_headers)
    assert done.status_code == 200
    again = client.post(url, json={"status": "dismissed"}, headers=employee_headers)
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "invalid_transition"
    # scalar column and JSON stay in sync; the filter sees it; audit rows written
    got = client.get("/api/alerts?status=actioned", headers=employee_headers).json()[
        "items"
    ]
    assert a["id"] in [i["id"] for i in got]
    with db.SessionLocal() as s:
        row = s.get(AlertRow, a["id"])
        assert row.status == row.data["status"] == "actioned"
        audits = (
            s.query(AuditLogRow)
            .filter_by(action="alert.status", entity_id=a["id"])
            .count()
        )
        assert audits == 2
    missing = client.post(
        "/api/alerts/ALR-NOPE/status",
        json={"status": "dismissed"},
        headers=employee_headers,
    )
    assert missing.status_code == 404


def test_market_offers_have_source(client, seeded_db, employee_headers):
    items = client.get("/api/market/offers", headers=employee_headers).json()["items"]
    assert items
    for o in items:
        assert o["sourceUrl"] and o["lastVerifiedAt"] and o["isSynthetic"] is True
        assert isinstance(o["isExpired"], bool)
        if o["dataAllowanceGb"]:
            assert o["pricePerGbSar"] == round(
                o["monthlyPriceSar"] / o["dataAllowanceGb"], 2
            )
        else:
            assert o["pricePerGbSar"] is None


def test_market_plans_sorted_with_price_per_gb(client, seeded_db, employee_headers):
    items = client.get("/api/market/plans", headers=employee_headers).json()["items"]
    assert items and all(p["isInternal"] for p in items)
    prices = [p["monthlyPriceSar"] for p in items]
    assert prices == sorted(prices)
    for p in items:
        if p["dataAllowanceGb"]:
            assert p["pricePerGbSar"] == round(
                p["monthlyPriceSar"] / p["dataAllowanceGb"], 2
            )
        else:
            assert p["pricePerGbSar"] is None


def test_pipeline_runs_honest_cost(client, seeded_db, employee_headers):
    body = client.get("/api/pipeline/runs", headers=employee_headers).json()
    run = body["items"][0]
    assert (
        len(run["stages"]) == 3 and run["totalTokens"] == 0 and run["totalCostUsd"] == 0
    )
    started = [r["startedAt"] for r in body["items"]]
    assert started == sorted(started, reverse=True)
    one = client.get(f"/api/pipeline/runs/{run['id']}", headers=employee_headers).json()
    assert one["id"] == run["id"] and "customerSegment" in one
    missing = client.get("/api/pipeline/runs/RUN-NOPE", headers=employee_headers)
    assert missing.status_code == 404
    failed = client.get("/api/pipeline/runs?status=failed", headers=employee_headers)
    assert failed.json()["total"] == 0


def test_requires_auth(client):
    for path in (
        "/api/alerts",
        "/api/market/offers",
        "/api/market/plans",
        "/api/pipeline/runs",
    ):
        assert client.get(path).status_code == 401
