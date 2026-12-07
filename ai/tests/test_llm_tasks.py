import json

from telsense_ai.llm.client import LLMError, LLMResult, LLMSession
from telsense_ai.llm.tasks import (
    extract_with_llm,
    numbers_in,
    rewrite_explanation,
    rewrite_notification,
)
from telsense_ai.models import L10n
from telsense_ai.s1.extract import NEEDS, TOPICS


class FakeClient:
    model = "fake-model"

    def __init__(self, *outputs):
        self.outputs = list(outputs)
        self.prompts: list[str] = []

    def complete(self, system, user, *, max_tokens, timeout_s):
        self.prompts.append(user)
        out = self.outputs.pop(0)
        if isinstance(out, Exception):
            raise out
        return LLMResult(text=out, tokens_in=10, tokens_out=5, cost_usd=0.0, model=self.model)


def session(*outputs, budget=5) -> LLMSession:
    return LLMSession(FakeClient(*outputs), budget=budget)


TEMPLATE = L10n(ar="باقتك تكفيك 30 جيجا", en="Your plan gives you 30 GB")


def test_vocab_exported():
    assert "more_data" in NEEDS and "allowance" in TOPICS


def test_extract_valid():
    s = session(json.dumps({"needs": ["more_data"], "sentiment": "negative", "topics": ["allowance"]}))
    assert extract_with_llm(s, "الباقة تخلص بسرعة") == (["more_data"], "negative", ["allowance"])


def test_extract_prompt_lists_vocabulary():
    s = session(json.dumps({"needs": [], "sentiment": "neutral", "topics": []}))
    extract_with_llm(s, "نص")
    prompt = s.client.prompts[0]
    assert all(n in prompt for n in NEEDS) and all(t in prompt for t in TOPICS)


def test_extract_fenced_json():
    body = json.dumps({"needs": ["roaming"], "sentiment": "neutral", "topics": ["roaming"]})
    s = session(f"Here you go:\n```json\n{body}\n```")
    assert extract_with_llm(s, "أسافر كثير") == (["roaming"], "neutral", ["roaming"])


def test_extract_drops_unknown_vocab():
    s = session(json.dumps({"needs": ["fly", "more_data"], "sentiment": "positive", "topics": ["moon"]}))
    assert extract_with_llm(s, "x") == (["more_data"], "positive", [])


def test_extract_invalid_sentiment_none():
    s = session(json.dumps({"needs": ["more_data"], "sentiment": "angry", "topics": []}))
    assert extract_with_llm(s, "x") is None


def test_extract_invalid_json_none():
    assert extract_with_llm(session("not json at all"), "x") is None


def test_session_failure_returns_none():
    assert extract_with_llm(session(LLMError("boom")), "x") is None
    assert rewrite_explanation(session(LLMError("boom")), {"gb": 30}, TEMPLATE) is None


def test_numbers_in():
    assert numbers_in("30 GB for 45.5 SAR") == {30.0, 45.5}
    assert numbers_in("٣٠ جيجا") == {30.0}
    assert numbers_in("no numbers") == set()


def test_rewrite_explanation_ok():
    out = json.dumps({"ar": "تحتاج 30 جيجا إضافية", "en": "You need 30 GB more"})
    assert rewrite_explanation(session(out), {"gb": 30}, TEMPLATE) == L10n(
        ar="تحتاج 30 جيجا إضافية", en="You need 30 GB more"
    )


def test_rewrite_rejects_invented_number():
    out = json.dumps({"ar": "تحتاج 45 جيجا", "en": "You need 45 GB"})
    assert rewrite_explanation(session(out), {"gb": 30}, TEMPLATE) is None


def test_rewrite_arabic_digits_ok():
    out = json.dumps({"ar": "تحتاج ٣٠ جيجا", "en": "You need 30 GB"})
    assert rewrite_explanation(session(out), {"gb": 30}, TEMPLATE) is not None


def test_rewrite_missing_language_none():
    assert rewrite_explanation(session(json.dumps({"ar": "نص"})), {"gb": 30}, TEMPLATE) is None


def test_notification_too_long_none():
    out = json.dumps({"ar": "ا" * 161, "en": "ok"})
    assert rewrite_notification(session(out), {"gb": 30}, TEMPLATE) is None


def test_notification_ok():
    out = json.dumps({"ar": "أضف 30 جيجا", "en": "Add 30 GB"})
    assert rewrite_notification(session(out), {"gb": 30}, TEMPLATE) == L10n(ar="أضف 30 جيجا", en="Add 30 GB")


def test_thousands_separator_not_decimal():
    """Review #3: '1,000' is one thousand, not 1.0."""
    assert numbers_in("Pay 1,000 SAR") == {1000.0}
    assert numbers_in("السعر ١٬٠٠٠ ريال") == {1000.0}


def test_ids_do_not_whitelist_numbers():
    """Review #3: digits inside plan ids must not allow '200 GB'."""
    out = json.dumps({"ar": "باقة 200 جيجا", "en": "Get 200 GB"})
    assert rewrite_notification(session(out), {"targetPlanId": "PLN-200", "gb": 30}, TEMPLATE) is None


def test_date_components_still_allowed():
    out = json.dumps({"ar": "العرض حتى 21 ديسمبر", "en": "Offer valid until 21 December"})
    facts = {"gb": 30, "validUntil": "2026-12-21"}
    assert rewrite_notification(session(out), facts, TEMPLATE) is not None


def test_sms_rejects_free_unlimited_claims():
    """Review #3: claims in words that the facts don't support."""
    for text in (
        {"ar": "انترنت غير محدود مجانا", "en": "Add 30 GB"},
        {"ar": "أضف 30 جيجا", "en": "FREE unlimited data"},
    ):
        assert rewrite_notification(session(json.dumps(text)), {"gb": 30}, TEMPLATE) is None
