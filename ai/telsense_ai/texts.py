"""Template-based bilingual text (LLM_MODE=off). Add keys in telsense_ai/templates/<stage>.py."""

from __future__ import annotations

from typing import Literal

from .models import CustomerProfile, L10n, Recommendation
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


def notification_draft(rec: Recommendation, profile: CustomerProfile) -> L10n:
    """Stub — real per-type drafts arrive in #A4."""
    return render("notification.generic")
