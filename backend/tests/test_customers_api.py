def test_list_filters(client, seeded_db, employee_headers):
    r = client.get(
        "/api/customers?segment=upgrade_required", headers=employee_headers
    ).json()
    assert all(i["segment"] == "upgrade_required" for i in r["items"])
    assert {"items", "total", "page", "pageSize"} <= r.keys()
    assert (
        client.get("/api/customers?q=CUS-000123", headers=employee_headers).json()[
            "total"
        ]
        == 1
    )


def test_list_sort_and_item_shape(client, seeded_db, employee_headers):
    r = client.get("/api/customers", headers=employee_headers).json()
    assert [i["id"] for i in r["items"]] == ["CUS-000123", "CUS-000245", "CUS-000404"]
    item = r["items"][0]
    expected = {
        "id", "regionId", "city", "planId", "planName", "monthlyPriceSar", "segment",
        "fitRatio", "depletionDate", "churnRiskScore", "openAlerts",
        "pendingRecommendation", "isSynthetic",
    }  # fmt: skip
    assert expected <= item.keys()
    assert item["openAlerts"] >= 1 and item["pendingRecommendation"] is True
    assert set(item["planName"]) == {"ar", "en"}


def test_list_other_filters(client, seeded_db, employee_headers):
    def total(qs):
        return client.get(f"/api/customers?{qs}", headers=employee_headers).json()[
            "total"
        ]

    assert total("planId=PLN-150") == 1
    assert total("q=cus-000245") == 1
    assert total("regionId=nowhere") == 0
    assert total("risk=high") <= 3


def test_detail_cus_000123(client, seeded_db, employee_headers):
    d = client.get("/api/customers/CUS-000123", headers=employee_headers).json()
    assert d["subscription"]["dataAllowanceGb"] == 150
    assert d["analysis"]["segment"] == "upgrade_required"
    assert d["recommendations"][0]["estimatedBusinessImpact"]["isEstimate"] is True
    assert d["policyStatus"] == "proposed"
    assert d["customer"]["id"] == "CUS-000123" and d["customer"]["regionName"]["en"]
    assert d["forecast"] is not None and d["remainingGb"] is not None
    assert isinstance(d["marketComparison"], list) and d["marketComparison"]
    assert "offerId" in d["marketComparison"][0]
    assert all("0551234567" not in f["textMasked"] for f in d["feedback"])
    assert all(n["isSimulated"] is True for n in d["notifications"])


def test_detail_unanalysed_customer(client, seeded_db, employee_headers):
    from app import db
    from app.tables import CustomerRow

    with db.SessionLocal() as s:
        row = s.get(CustomerRow, "CUS-000404")
        row.profile = None
        row.latest_analysis_id = None
        s.commit()
    r = client.get("/api/customers/CUS-000404", headers=employee_headers)
    assert r.status_code == 200
    d = r.json()
    assert d["analysis"] is None and d["forecast"] is None and d["subscription"] is None


def test_detail_404(client, employee_headers):
    r = client.get("/api/customers/CUS-NOPE", headers=employee_headers)
    assert r.status_code == 404


def test_requires_auth(client, seeded_db):
    assert client.get("/api/customers").status_code == 401


def test_usage_series(client, seeded_db, employee_headers):
    u = client.get(
        "/api/customers/CUS-000123/usage?days=30", headers=employee_headers
    ).json()
    assert len(u["items"]) <= 30
    assert u["allowanceGb"] == 150
    assert u["forecastLine"][-1]["date"] <= "2026-12-21"
    assert u["forecastLine"][0]["date"] == u["cycleStart"]


def test_usage_days_bounds(client, seeded_db, employee_headers):
    r = client.get("/api/customers/CUS-000123/usage?days=500", headers=employee_headers)
    assert r.status_code == 422


def test_pagination_bounds(client, seeded_db, employee_headers):
    r = client.get("/api/customers?pageSize=500", headers=employee_headers)
    assert r.status_code == 422
