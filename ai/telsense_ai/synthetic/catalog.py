"""Synthetic plan catalogue and competitor offers (#12). Hypothetical prices — not real market data (§10.2)."""

from __future__ import annotations

# (plan_id, allowance_gb or None = unlimited, monthly_price_sar, voice_minutes or None, benefits_en, benefits_ar)
PLANS: list[tuple[str, float | None, float, int | None, str, str]] = [
    ("PLN-010", 10, 50, 300, "", ""),
    ("PLN-025", 25, 75, 500, "Free social media", "تواصل اجتماعي مجاني"),
    ("PLN-050", 50, 100, 1000, "Free social media", "تواصل اجتماعي مجاني"),
    ("PLN-100", 100, 200, 1500, "Free social media|2 GB roaming", "تواصل اجتماعي مجاني|2 جيجا تجوال"),
    ("PLN-150", 150, 300, 1500, "Free social media|5 GB roaming", "تواصل اجتماعي مجاني|5 جيجا تجوال"),
    ("PLN-200", 200, 350, 2000, "Free social media|10 GB roaming", "تواصل اجتماعي مجاني|10 جيجا تجوال"),
    ("PLN-UNL", None, 450, None, "Unlimited local calls|20 GB roaming", "مكالمات محلية بلا حدود|20 جيجا تجوال"),
]

PLAN_WEIGHTS: dict[str, float] = {
    "PLN-010": 0.08, "PLN-025": 0.15, "PLN-050": 0.22, "PLN-100": 0.22,
    "PLN-150": 0.15, "PLN-200": 0.10, "PLN-UNL": 0.08,
}

PLAN_BY_ID = {p[0]: p for p in PLANS}


def plan_name(plan_id: str) -> tuple[str, str]:
    allowance = PLAN_BY_ID[plan_id][1]
    if allowance is None:
        return "Unlimited", "غير محدود"
    return f"Data {int(allowance)}", f"بيانات {int(allowance)}"


VERIFIED_AT = "2026-12-05T12:00:00Z"

# (offer_id, provider, plan_name, monthly_price_sar, allowance_gb or None, benefits, eligibility, valid_until)
# Three are clearly (>= 20 %) cheaper than the internal plan with the same or smaller allowance:
# OFR-C-0042 (120 GB / 75 vs PLN-150 300), OFR-C-0046 (200 GB / 260 vs PLN-200 350), OFR-C-0050 (50 GB / 78 vs PLN-050 100).
COMPETITOR_OFFERS: list[tuple[str, str, str, float, float | None, str, str, str]] = [
    ("OFR-C-0042", "mvno_other", "Sample — 120GB", 75, 120, "Free social media", "New lines and port-in", "2026-12-31"),
    ("OFR-C-0043", "zain", "Sample — 200GB + roaming", 320, 200, "5 GB roaming", "All customers", "2027-01-31"),
    ("OFR-C-0044", "stc", "Sample — 30GB", 95, 30, "", "All customers", "2027-01-31"),
    ("OFR-C-0045", "stc", "Sample — 100GB", 220, 100, "Free social media", "All customers", "2027-01-31"),
    ("OFR-C-0046", "stc", "Sample — 200GB", 260, 200, "Free social media", "Port-in only", "2026-12-31"),
    ("OFR-C-0047", "mobily", "Sample — 25GB", 80, 25, "", "All customers", "2027-01-31"),
    ("OFR-C-0048", "mobily", "Sample — 150GB", 320, 150, "Free social media", "All customers", "2027-01-31"),
    ("OFR-C-0049", "mobily", "Sample — Unlimited", 450, None, "Unlimited local calls", "All customers", "2027-01-31"),
    ("OFR-C-0050", "zain", "Sample — 50GB", 78, 50, "", "New lines only", "2026-12-31"),
    ("OFR-C-0051", "zain", "Sample — 300GB", 420, 300, "10 GB roaming", "All customers", "2027-01-31"),
    ("OFR-C-0052", "mvno_other", "Sample — 20GB", 60, 20, "", "All customers", "2027-01-31"),
    ("OFR-C-0053", "mvno_other", "Sample — 60GB", 130, 60, "", "All customers", "2027-01-31"),
]


def offer_url(offer_id: str) -> str:
    return f"https://example.com/synthetic/{offer_id}"
