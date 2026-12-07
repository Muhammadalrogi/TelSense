import json

import httpx
import pytest

from telsense_ai.config import load_policy
from telsense_ai.llm.client import LLMResult, LLMSession, OpenAICompatClient, get_client

LLM_VARS = ("LLM_MODE", "LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL")


@pytest.fixture(autouse=True)
def clean_env(monkeypatch):
    for v in LLM_VARS:
        monkeypatch.delenv(v, raising=False)


def _ok(content: str = '{"a": 1}', prompt: int = 12, completion: int = 5) -> httpx.Response:
    return httpx.Response(
        200,
        json={
            "choices": [{"message": {"content": content}}],
            "usage": {"prompt_tokens": prompt, "completion_tokens": completion},
        },
    )


def _client(handler, **kw) -> OpenAICompatClient:
    return OpenAICompatClient(
        "https://llm.example/v1", "k", "test-model", transport=httpx.MockTransport(handler), **kw
    )


def test_get_client_off_by_default():
    assert get_client(load_policy()) is None


def test_get_client_live_needs_all_vars(monkeypatch):
    monkeypatch.setenv("LLM_MODE", "live")
    monkeypatch.setenv("LLM_BASE_URL", "https://llm.example/v1")
    monkeypatch.setenv("LLM_MODEL", "m")
    assert get_client(load_policy()) is None  # no key
    monkeypatch.setenv("LLM_API_KEY", "k")
    client = get_client(load_policy())
    assert client is not None and client.model == "m"


def test_complete_parses_usage():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["auth"] = request.headers["authorization"]
        seen["url"] = str(request.url)
        seen["body"] = json.loads(request.content)
        return _ok()

    r = _client(handler).complete("sys", "user", max_tokens=50, timeout_s=8)
    assert r == LLMResult(text='{"a": 1}', tokens_in=12, tokens_out=5, cost_usd=0.0, model="test-model")
    assert seen["auth"] == "Bearer k"
    assert seen["url"] == "https://llm.example/v1/chat/completions"
    assert seen["body"]["model"] == "test-model"
    assert seen["body"]["response_format"] == {"type": "json_object"}


def test_429_long_retry_after_gives_up():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(429, headers={"retry-after": "30"})

    session = LLMSession(_client(handler), budget=5)
    assert session.call("s", "u") is None
    assert len(calls) == 1


def test_429_short_retry_after_retries_once(monkeypatch):
    monkeypatch.setattr("telsense_ai.llm.client.time.sleep", lambda s: None)
    responses = [httpx.Response(429, headers={"retry-after": "1"}), _ok()]

    def handler(request):
        return responses.pop(0)

    assert LLMSession(_client(handler), budget=5).call("s", "u") is not None


def test_session_budget():
    calls = []

    def handler(request):
        calls.append(1)
        return _ok()

    session = LLMSession(_client(handler), budget=2)
    assert session.call("s", "u") is not None
    assert session.call("s", "u") is not None
    assert session.call("s", "u") is None
    assert len(calls) == 2
    assert [r.tokens_in for r in session.drain()] == [12, 12]
    assert session.drain() == []


def test_server_error_returns_none():
    session = LLMSession(_client(lambda r: httpx.Response(500)), budget=3)
    assert session.call("s", "u") is None


def test_timeout_returns_none():
    def handler(request):
        raise httpx.ReadTimeout("slow", request=request)

    assert LLMSession(_client(handler), budget=3).call("s", "u") is None


def test_policy_llm_section():
    assert load_policy().llm.max_calls_per_import == 25


def test_get_client_from_explicit_env():
    env = {"LLM_MODE": "live", "LLM_BASE_URL": "https://x/v1", "LLM_API_KEY": "k", "LLM_MODEL": "m2"}
    assert get_client(load_policy(), env=env).model == "m2"
    assert get_client(load_policy(), env={**env, "LLM_MODE": "off"}) is None


def test_circuit_breaker_after_two_failures():
    """Review #2: a slow/down provider must not cost the whole budget in timeouts."""
    calls = []

    def handler(request):
        calls.append(1)
        raise httpx.ReadTimeout("slow", request=request)

    session = LLMSession(_client(handler), budget=10)
    for _ in range(5):
        assert session.call("s", "u") is None
    assert len(calls) == 2 and session.remaining == 0


def test_success_resets_failure_count():
    responses = [httpx.Response(500), _ok(), httpx.Response(500), _ok()]
    session = LLMSession(_client(lambda r: responses.pop(0)), budget=10)
    results = [session.call("s", "u") for _ in range(4)]
    assert [r is not None for r in results] == [False, True, False, True]


def test_first_failure_logged_as_warning(caplog):
    """Review #4: a wrong model id or key must be visible in the logs."""
    session = LLMSession(_client(lambda r: httpx.Response(404, json={"error": "model not found"})), budget=3)
    with caplog.at_level("WARNING", logger="telsense.llm"):
        session.call("s", "u")
    assert any("404" in r.getMessage() and r.levelname == "WARNING" for r in caplog.records)
    assert not any(
        "Bearer" in r.getMessage() or " k" in r.getMessage().split(":")[-1] for r in caplog.records
    )


def test_max_tokens_from_policy():
    """Review #6: completion budget is configurable (reasoning models spend tokens thinking)."""
    p = load_policy()
    assert p.llm.extract_max_tokens >= 300 and p.llm.rewrite_max_tokens >= 500
