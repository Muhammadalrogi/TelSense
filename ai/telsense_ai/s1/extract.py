"""Rule-based needs/sentiment/topic extraction from Arabic/English feedback (LLM_MODE=off, model "rules-v0")."""

from __future__ import annotations

import re
from typing import Literal

Sentiment = Literal["negative", "neutral", "positive"]

_TASHKEEL = re.compile(r"[ً-ْٰـ]")
_ARABIC_MAP = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي"})


def normalize_arabic(text: str) -> str:
    """Lower-case; strip tashkeel/tatweel; أ/إ/آ→ا, ة→ه, ى→ي."""
    return _TASHKEEL.sub("", text).translate(_ARABIC_MAP).lower()


# need → (topic, keywords). Order defines output order.
_NEEDS: dict[str, tuple[str, list[str]]] = {
    "more_data": (
        "allowance",
        [
            "تخلص",
            "تنتهي",
            "خلصت",
            "ما تكفي",
            "ماتكفي",
            "ما تكفيني",
            "نفاد",
            "نفذت",
            "runs out",
            "run out",
            "ran out",
            "not enough data",
            "data finished",
        ],
    ),
    "lower_price": (
        "price",
        ["غالي", "غاليه", "السعر", "الاسعار", "مكلف", "expensive", "price", "too much", "costly"],
    ),
    "roaming": ("roaming", ["تجوال", "اسافر", "سفر", "roaming", "travel"]),
    "more_minutes": ("allowance", ["دقائق", "الدقايق", "minutes"]),
    "better_speed": ("speed", ["بطيء", "بطيئ", "بطء", "سرعه", "slow", "speed"]),
}
# topic-only keywords
_TOPICS: dict[str, list[str]] = {
    "addons": ["اضافات", "اضافه", "اضافيه", "add-on", "addon", "top up", "top-up"],
    "service": ["خدمه العملاء", "الدعم", "تغطيه", "customer service", "support", "coverage"],
}
_TOPIC_ORDER = ["allowance", "addons", "price", "roaming", "speed", "service"]
NEEDS: list[str] = list(_NEEDS)  # public vocabularies (also used by the LLM extractor, #29)
TOPICS: list[str] = list(_TOPIC_ORDER)
_POSITIVE = ["ممتاز", "شكرا", "رائع", "great", "excellent", "thanks", "thank you", "happy"]
_NEGATIVE = ["سيء", "سيئ", "مشكله", "اضطر", "زعلان", "bad", "problem", "annoyed", "terrible", "worst"]


def _has(text: str, words: list[str]) -> bool:
    return any(normalize_arabic(w) in text for w in words)


def extract_signals(text: str) -> tuple[list[str], Sentiment, list[str]]:
    """Return (needs, sentiment, topics) using keyword rules."""
    norm = normalize_arabic(text)
    needs, topics = [], set()
    for need, (topic, words) in _NEEDS.items():
        if _has(norm, words):
            needs.append(need)
            topics.add(topic)
    topics.update(topic for topic, words in _TOPICS.items() if _has(norm, words))
    if needs or _has(norm, _NEGATIVE):
        sentiment: Sentiment = "negative"
    elif _has(norm, _POSITIVE):
        sentiment = "positive"
    else:
        sentiment = "neutral"
    return needs, sentiment, [t for t in _TOPIC_ORDER if t in topics]
