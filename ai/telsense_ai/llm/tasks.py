"""LLM tasks (#29): feedback extraction and text rewriting, each guarded so a bad answer → None.

Callers pass only masked text and facts computed by deterministic code. None means "keep the
rules/template result".
"""

from __future__ import annotations

import json
import re

from ..models import L10n
from ..s1.extract import NEEDS, TOPICS
from .client import LLMSession

SENTIMENTS = ("negative", "neutral", "positive")

_SYSTEM = (
    "You assist a telecom operator's internal analytics tool. Reply with one JSON object only. "
    "Write natural Saudi-friendly Arabic and clear English. Use only the facts given; never add "
    "numbers, prices, dates or plan names that are not in the facts. Churn is only ever a possible "
    "risk, never a certainty. Do not promise automatic plan changes."
)

_FENCE = re.compile(r"\{.*\}", re.DOTALL)
_NUMBER = re.compile(r"\d+(?:[.,]\d+)?")
_ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫", "01234567890123456789.")
_THOUSANDS = re.compile(r"(?<=\d)[,٬](?=\d{3}(?!\d))")
_ISO_DATE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})")
# Offer claims the facts never support; rejected in customer messages unless the template says it.
_SMS_DENY = ("free", "unlimited", "guarantee", "مجان", "غير محدود", "مضمون")


def _json(text: str) -> dict | None:
    match = _FENCE.search(text or "")
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except ValueError:
        return None
    return data if isinstance(data, dict) else None


def numbers_in(text: str) -> set[float]:
    """Every number in `text` (Western or Arabic-Indic digits) as a float."""
    text = _THOUSANDS.sub("", text.translate(_ARABIC_DIGITS))
    return {float(n.replace(",", ".")) for n in _NUMBER.findall(text)}


def _fact_numbers(facts: dict) -> set[float]:
    """Numbers the model may use: numeric facts and the parts of ISO dates — never digits inside ids."""
    out: set[float] = set()
    for value in facts.values():
        if isinstance(value, bool) or value is None:
            continue
        if isinstance(value, int | float):
            out.add(float(value))
        elif m := _ISO_DATE.match(str(value)):
            out |= {float(x) for x in m.groups()}
    return out


def extract_with_llm(session: LLMSession, masked_text: str) -> tuple[list[str], str, list[str]] | None:
    user = (
        "Classify this customer comment (Arabic or English, may be dialect).\n"
        f"Allowed needs: {', '.join(NEEDS)}\n"
        f"Allowed topics: {', '.join(TOPICS)}\n"
        f"Allowed sentiment: {', '.join(SENTIMENTS)}\n"
        'Answer as {"needs": [...], "sentiment": "...", "topics": [...]}.\n'
        f"Comment: {masked_text}"
    )
    result = session.call(_SYSTEM, user, max_tokens=session.extract_max_tokens)
    data = _json(result.text) if result else None
    if not data or data.get("sentiment") not in SENTIMENTS:
        return None
    needs = [n for n in NEEDS if n in (data.get("needs") or [])]
    topics = [t for t in TOPICS if t in (data.get("topics") or [])]
    return needs, data["sentiment"], topics


def _rewrite(
    session: LLMSession,
    task: str,
    facts: dict,
    template: L10n,
    max_chars: int | None,
    deny_claims: bool = False,
) -> L10n | None:
    limit = f" Each language at most {max_chars} characters." if max_chars else ""
    user = (
        f"{task}{limit}\n"
        f"Facts (JSON): {json.dumps(facts, ensure_ascii=False, default=str)}\n"
        f"Current template text: {json.dumps(template.model_dump(), ensure_ascii=False)}\n"
        'Answer as {"ar": "...", "en": "..."}.'
    )
    result = session.call(_SYSTEM, user, max_tokens=session.rewrite_max_tokens)
    data = _json(result.text) if result else None
    if not data:
        return None
    ar, en = data.get("ar"), data.get("en")
    if not (isinstance(ar, str) and isinstance(en, str) and ar.strip() and en.strip()):
        return None
    ar, en = ar.strip(), en.strip()
    if max_chars and (len(ar) > max_chars or len(en) > max_chars):
        return None
    template_text = template.ar + " " + template.en
    allowed = _fact_numbers(facts) | numbers_in(template_text)
    if not (numbers_in(ar) | numbers_in(en)) <= allowed:
        return None
    if deny_claims:
        said, ours = (ar + " " + en).lower(), template_text.lower()
        if any(w in said and w not in ours for w in _SMS_DENY):
            return None
    return L10n(ar=ar, en=en)


def rewrite_explanation(session: LLMSession, facts: dict, template: L10n) -> L10n | None:
    return _rewrite(
        session,
        "Rewrite this plan-fit explanation for a telecom employee in 1-2 short sentences.",
        facts,
        template,
        None,
    )


def rewrite_notification(
    session: LLMSession, facts: dict, template: L10n, max_chars: int = 160
) -> L10n | None:
    return _rewrite(
        session,
        (
            "Rewrite this SMS offer to the customer: friendly, personal, one clear action. "
            "Keep the monthly price if the template states it. Any saving is an estimate: "
            "if you mention it, say so (e.g. 'حوالي' / 'about')."
        ),
        facts,
        template,
        max_chars,
        deny_claims=True,
    )
