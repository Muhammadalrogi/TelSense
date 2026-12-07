import json
import re
from datetime import date
from pathlib import Path

import pytest

from telsense_ai.config import load_policy
from telsense_ai.llm.client import LLMError, LLMResult, LLMSession
from telsense_ai.models import StageId
from telsense_ai.pipeline import run_customer
from telsense_ai.s1.reader import read_import

SAMPLES = Path(__file__).resolve().parents[2] / "docs" / "samples" / "import"
AS_OF = date(2026, 12, 7)
EXPLANATION = {"ar": "شرح مكتوب بالمودل", "en": "Model-written explanation"}
MESSAGE = {"ar": "عرض خاص لك", "en": "A special offer for you"}


class RoutingClient:
    """Answers by prompt kind; records every user prompt."""

    model = "fake-model"

    def __init__(self, fail: bool = False):
        self.fail = fail
        self.prompts: list[str] = []

    def complete(self, system, user, *, max_tokens, timeout_s):
        self.prompts.append(user)
        if self.fail:
            raise LLMError("timeout")
        if user.startswith("Classify"):
            text = json.dumps({"needs": ["more_data"], "sentiment": "negative", "topics": ["allowance"]})
        elif "explanation" in user:
            text = json.dumps(EXPLANATION, ensure_ascii=False)
        else:
            text = json.dumps(MESSAGE, ensure_ascii=False)
        return LLMResult(text=text, tokens_in=100, tokens_out=20, cost_usd=0.0, model=self.model)


@pytest.fixture(scope="module")
def parsed():
    return read_import(SAMPLES)


def _bundle(parsed, cid):
    return next(b for b in parsed.bundles if b.customer_id == cid)


def _run(parsed, cid, llm=None):
    return run_customer(_bundle(parsed, cid), parsed.catalog, load_policy(), AS_OF, llm=llm)


def _models(result):
    return {s.stage: s.model for s in result.stages}


def test_no_llm_unchanged(parsed):
    r = _run(parsed, "CUS-000123")
    assert _models(r) == {
        StageId.s1_preparation: "rules-v0",
        StageId.s2_needs_analysis: "template-v0",
        StageId.s3_offer_optimization: "template-v0",
    }
    assert all(s.tokens_in == 0 for s in r.stages)


def test_llm_used_records_tokens(parsed):
    r = _run(parsed, "CUS-000123", LLMSession(RoutingClient(), budget=10))
    assert r.status == "success"
    assert set(_models(r).values()) == {"fake-model"}
    s1 = r.stages[0]
    assert (s1.tokens_in, s1.tokens_out) == (100, 20)
    assert r.profile.feedback_signals[0].extraction_method == "fake-model"
    assert r.analysis.explanation.model_dump() == EXPLANATION
    assert r.recommendations[0].notification_draft.model_dump() == MESSAGE


def test_llm_failure_falls_back(parsed):
    base = _run(parsed, "CUS-000123")
    r = _run(parsed, "CUS-000123", LLMSession(RoutingClient(fail=True), budget=10))
    assert r.status == "success"
    assert _models(r) == _models(base)
    assert r.analysis.explanation == base.analysis.explanation
    assert r.recommendations[0].notification_draft == base.recommendations[0].notification_draft


def test_unmasked_phone_never_sent(parsed):
    client = RoutingClient()
    _run(parsed, "CUS-000404", LLMSession(client, budget=10))
    assert client.prompts, "the feedback comment should have been sent (masked)"
    assert not any(re.search(r"05\d{8}", p) for p in client.prompts)


def test_budget_exhausted_midway(parsed):
    base = _run(parsed, "CUS-000123")
    r = _run(parsed, "CUS-000123", LLMSession(RoutingClient(), budget=1))
    assert r.status == "success"
    assert r.stages[0].model == "fake-model"  # the one call went to S1 extraction
    assert r.stages[1].model == "template-v0"
    assert r.analysis.explanation == base.analysis.explanation


def test_notification_facts_mark_saving_as_estimate(parsed):
    """Estimated savings must never read as verified (spec §19); the new price must be available."""
    client = RoutingClient()
    _run(parsed, "CUS-000123", LLMSession(client, budget=10))
    sms_prompt = next(p for p in client.prompts if "SMS" in p)
    facts = json.loads(sms_prompt.split("Facts (JSON): ", 1)[1].split("\n", 1)[0])
    assert "monthlySavingSar" not in facts
    assert facts["estimatedMonthlySavingSar"] == 40.0
    assert facts["newMonthlyPriceSar"] == 350.0
    assert "estimate" in sms_prompt.lower()
