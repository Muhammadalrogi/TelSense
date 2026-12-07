SEGMENTS = {
    "upgrade_required",
    "optimal_plan",
    "downgrade_opportunity",
    "insufficient_data",
}


def test_overview_shape(client, seeded_db, employee_headers):
    o = client.get("/api/overview", headers=employee_headers).json()
    assert set(o["segments"]) == SEGMENTS
    assert round(sum(s["pct"] for s in o["segments"].values())) in (99, 100, 101)
    assert o["isEstimate"] is True and o["pipeline"]["totalTokens"] == 0
    assert o["policyStatus"] == "proposed"
    assert o["totalCustomers"] == 3 and o["analyzedCustomers"] == 3
    assert o["segments"]["upgrade_required"]["count"] == 1
    assert set(o["openAlerts"]) == {"high", "medium", "low"}
    assert o["pipeline"]["engine"] == "rules-v0/template-v0"
    assert o["pipeline"]["runs"] == 3
    assert o["lastImport"] is not None and o["asOfDate"] == "2026-12-07"
    assert o["pendingRecommendations"] >= 1


def test_overview_empty_db(client, employee_headers):
    o = client.get("/api/overview", headers=employee_headers).json()
    assert o["totalCustomers"] == 0 and o["lastImport"] is None
    assert all(s["pct"] == 0 for s in o["segments"].values())


def test_regions_all_13_normalised(client, seeded_db, employee_headers):
    r = client.get(
        "/api/regions?mode=upgrade_required", headers=employee_headers
    ).json()
    assert len(r["items"]) == 13 and r["mode"] == "upgrade_required"
    for it in r["items"]:
        assert set(it["name"]) == {"ar", "en"}
        if it["analyzedCustomers"]:
            assert 0 <= it["value"] <= 100
    for mode in ("downgrade_opportunity", "churn_risk", "usage_trend"):
        resp = client.get(f"/api/regions?mode={mode}", headers=employee_headers)
        assert resp.status_code == 200


def test_regions_bad_mode(client, employee_headers):
    resp = client.get("/api/regions?mode=coverage", headers=employee_headers)
    assert resp.status_code == 422


def test_segments(client, seeded_db, employee_headers):
    items = client.get("/api/segments", headers=employee_headers).json()["items"]
    assert len(items) == 4 and {i["segment"] for i in items} == SEGMENTS
    for i in items:
        assert len(i["topRegions"]) <= 3
        if i["count"] == 0:
            assert i["avgFitRatio"] is None


def test_requires_auth(client):
    assert client.get("/api/overview").status_code == 401
