"""Template-based bilingual text (LLM_MODE=off). Add keys in telsense_ai/templates/<stage>.py."""

from __future__ import annotations

from typing import Literal

from .models import CustomerProfile, L10n, Recommendation, RecommendationType
from .templates import alerts, common, notifications, s2, s3

TEMPLATES: dict[str, dict[Literal["ar", "en"], str]] = {}
for _module in (common, s2, s3, alerts, notifications):
    _dupes = TEMPLATES.keys() & _module.TEMPLATES.keys()
    if _dupes:
        raise ValueError(f"duplicate template keys: {sorted(_dupes)}")
    TEMPLATES.update(_module.TEMPLATES)


def render(key: str, **params) -> L10n:
    """Render template `key` in both languages; raises KeyError for an unknown key."""
    tpl = TEMPLATES[key]
    return L10n(ar=tpl["ar"].format(**params), en=tpl["en"].format(**params))


def _n(x: float | None) -> int | float:
    """30.0 -> 30, 12.5 -> 12.5 (numbers read naturally in an SMS)."""
    x = x or 0
    return int(x) if float(x).is_integer() else round(x, 2)


def notification_draft(rec: Recommendation, profile: CustomerProfile) -> L10n:
    """Customer message for `rec`, filled with the offer's numbers (#17). ≤ 160 chars per language."""
    if rec.type in (RecommendationType.no_action, RecommendationType.keep_plan):
        return render("notification.generic")
    key = f"notification.{rec.type.value}"
    if key not in TEMPLATES:
        return render("notification.generic")
    offer = rec.offer
    benefit = rec.estimated_customer_benefit
    current_price = profile.subscription.monthly_price_sar
    params = {
        "gb": _n(offer.extra_data_gb if offer else benefit.extra_data_gb),
        "price": _n(offer.price_sar if offer and offer.price_sar is not None
                    else current_price + rec.estimated_business_impact.monthly_revenue_delta_sar),
        "pct": _n(offer.discount_pct if offer else None),
        "saving": _n(benefit.monthly_saving_sar),
        "plan": (offer.target_plan_id if offer and offer.target_plan_id else profile.subscription.plan_id),
    }
    return render(key, **params)
