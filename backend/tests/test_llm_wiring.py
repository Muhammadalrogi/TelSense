"""#29: the hosted model is used for user imports only, never for the seed."""

import json
from datetime import date
from pathlib import Path

import pytest
from app.services import orchestrator, seed
from app.services.orchestrator import finish_import_job, run_import, start_import_job
from app.tables import PipelineRunRow
from telsense_ai.config import load_policy
from telsense_ai.llm.client import LLMResult
from telsense_ai.s1.reader import read_import

SAMPLES = Path(__file__).resolve().parents[2] / "docs" / "samples" / "import"


class CountingClient:
    model = "fake-model"

    def __init__(self):
        self.calls = 0

    def complete(self, system, user, *, max_tokens, timeout_s):
        self.calls += 1
        if user.startswith("Classify"):
            text = json.dumps(
                {
                    "needs": ["more_data"],
                    "sentiment": "negative",
                    "topics": ["allowance"],
                }
            )
        else:
            text = json.dumps(
                {"ar": "نص من المودل", "en": "Model text"}, ensure_ascii=False
            )
        return LLMResult(
            text=text, tokens_in=50, tokens_out=10, cost_usd=0.0, model=self.model
        )


@pytest.fixture
def fake_client(monkeypatch):
    client = CountingClient()
    monkeypatch.setattr(orchestrator, "llm_client", lambda policy: client)
    return client


@pytest.fixture
def parsed():
    return read_import(SAMPLES)


def test_seed_import_never_calls_model(db_session, fake_client, parsed, monkeypatch):
    monkeypatch.setattr(seed, "_load_seed_import", lambda as_of: parsed)
    assert seed.seed_if_empty(db_session) is True
    assert fake_client.calls == 0


def test_user_import_uses_model(db_session, fake_client, parsed):
    job = start_import_job(db_session, parsed, "USR-0001")
    stats = run_import(db_session, parsed, job.id, date(2026, 12, 7), load_policy())
    finish_import_job(db_session, job.id, stats)
    assert fake_client.calls > 0
    run = db_session.query(PipelineRunRow).filter_by(customer_id="CUS-000123").one()
    assert run.stages[0]["model"] == "fake-model"
    assert run.total_tokens > 0


def test_user_import_respects_budget(db_session, fake_client, parsed, monkeypatch):
    policy = load_policy()
    policy = policy.model_copy(
        update={"llm": policy.llm.model_copy(update={"max_calls_per_import": 2})}
    )
    job = start_import_job(db_session, parsed, "USR-0001")
    run_import(db_session, parsed, job.id, date(2026, 12, 7), policy)
    assert fake_client.calls == 2


def test_no_open_transaction_during_model_calls(db_session, parsed, monkeypatch):
    """Review #1: network calls must not hold the DB write lock."""
    seen = []

    class TxCheckingClient(CountingClient):
        def complete(self, system, user, *, max_tokens, timeout_s):
            seen.append(db_session.in_transaction())
            return super().complete(
                system, user, max_tokens=max_tokens, timeout_s=timeout_s
            )

    monkeypatch.setattr(orchestrator, "llm_client", lambda policy: TxCheckingClient())
    job = start_import_job(db_session, parsed, "USR-0001")
    run_import(db_session, parsed, job.id, date(2026, 12, 7), load_policy())
    assert seen and not any(seen)


def test_live_config_in_dotenv_is_ignored_by_tests(tmp_path, monkeypatch):
    """Review #5: a real backend/.env with LLM_MODE=live must not switch the model on in tests."""
    from app.settings import get_settings

    (tmp_path / ".env").write_text(
        "LLM_MODE=live\nLLM_BASE_URL=https://example.invalid/v1\nLLM_MODEL=x\nLLM_API_KEY=dummy\n",
        encoding="utf-8",
    )
    monkeypatch.chdir(tmp_path)
    get_settings.cache_clear()
    assert get_settings().llm_api_key == "dummy"  # the temp .env was really read
    assert orchestrator.llm_client(load_policy()) is None


def test_health_reports_effective_llm_mode(client, monkeypatch):
    """Review #4: health says live only when a client can actually be built."""
    monkeypatch.setenv("LLM_MODE", "live")
    monkeypatch.setenv("LLM_API_KEY", "")  # no key, whatever a local backend/.env says
    from app.settings import get_settings

    get_settings.cache_clear()
    assert client.get("/api/health").json()["llmMode"] == "off"
