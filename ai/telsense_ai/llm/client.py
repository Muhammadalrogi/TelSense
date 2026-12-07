"""Optional hosted LLM (#29): one OpenAI-compatible chat-completions adapter + a call budget.

Off unless LLM_MODE=live and LLM_BASE_URL, LLM_API_KEY, LLM_MODEL are set. Callers must send only
masked text. Any failure returns None so the caller keeps the rules/template result.
"""

from __future__ import annotations

import logging
import os
import time
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Protocol

import httpx

from ..config import Policy

log = logging.getLogger("telsense.llm")

# USD per million tokens (input, output). Unknown model → cost 0.0, never guessed (free tier).
PRICE_PER_MTOK: dict[str, tuple[float, float]] = {}


class LLMError(Exception):
    pass


@dataclass(frozen=True)
class LLMResult:
    text: str
    tokens_in: int
    tokens_out: int
    cost_usd: float
    model: str


class LLMClient(Protocol):
    model: str

    def complete(self, system: str, user: str, *, max_tokens: int, timeout_s: float) -> LLMResult: ...


class OpenAICompatClient:
    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        transport: httpx.BaseTransport | None = None,
        max_retry_after_s: float = 5.0,
    ):
        self.model = model
        self._url = base_url.rstrip("/") + "/chat/completions"
        self._headers = {"Authorization": f"Bearer {api_key}"}
        self._http = httpx.Client(transport=transport)
        self._max_retry_after_s = max_retry_after_s

    def complete(self, system: str, user: str, *, max_tokens: int, timeout_s: float) -> LLMResult:
        body = {
            "model": self.model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "max_tokens": max_tokens,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }
        for attempt in (1, 2):
            try:
                resp = self._http.post(
                    self._url,
                    json=body,
                    headers=self._headers,
                    timeout=httpx.Timeout(timeout_s, connect=3.0),
                )
            except httpx.HTTPError as exc:
                raise LLMError(f"request failed: {type(exc).__name__}") from exc
            if resp.status_code == 429 and attempt == 1:
                wait = _retry_after(resp)
                if wait is not None and wait <= self._max_retry_after_s:
                    time.sleep(wait)
                    continue
            if resp.status_code != 200:
                raise LLMError(f"HTTP {resp.status_code}: {resp.text[:200]}")  # provider error, never the key
            try:
                data = resp.json()
                text = data["choices"][0]["message"]["content"] or ""
                usage = data.get("usage") or {}
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                raise LLMError("unexpected response shape") from exc
            t_in, t_out = int(usage.get("prompt_tokens", 0)), int(usage.get("completion_tokens", 0))
            p_in, p_out = PRICE_PER_MTOK.get(self.model, (0.0, 0.0))
            cost = round((t_in * p_in + t_out * p_out) / 1_000_000, 6)
            return LLMResult(text=text, tokens_in=t_in, tokens_out=t_out, cost_usd=cost, model=self.model)
        raise LLMError("rate limited")


def _retry_after(resp: httpx.Response) -> float | None:
    try:
        return float(resp.headers.get("retry-after", ""))
    except ValueError:
        return None


def get_client(policy: Policy, env: Mapping[str, str | None] | None = None) -> LLMClient | None:
    """`env` defaults to os.environ; the backend passes its settings (which also read backend/.env)."""
    env = os.environ if env is None else env
    if (env.get("LLM_MODE") or "off").lower() != "live":
        return None
    base, key, model = ((env.get(v) or "").strip() for v in ("LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"))
    if not (base and key and model):
        log.warning("LLM_MODE=live but LLM_BASE_URL/LLM_API_KEY/LLM_MODEL missing; using rules/templates")
        return None
    return OpenAICompatClient(base, key, model, max_retry_after_s=policy.llm.max_retry_after_s)


class LLMSession:
    """A client plus a call budget and the results used so far (for stage token accounting)."""

    MAX_CONSECUTIVE_FAILURES = 2  # then stop calling: a slow/down provider must not stall the import

    def __init__(
        self,
        client: LLMClient,
        budget: int,
        timeout_s: float = 8.0,
        extract_max_tokens: int = 400,
        rewrite_max_tokens: int = 700,
    ):
        self.client = client
        self.remaining = budget
        self.timeout_s = timeout_s
        self.extract_max_tokens = extract_max_tokens
        self.rewrite_max_tokens = rewrite_max_tokens
        self.used: list[LLMResult] = []
        self._failures = 0
        self._warned = False

    def call(self, system: str, user: str, max_tokens: int = 400) -> LLMResult | None:
        if self.remaining <= 0:
            return None
        self.remaining -= 1
        try:
            result = self.client.complete(system, user, max_tokens=max_tokens, timeout_s=self.timeout_s)
        except LLMError as exc:
            self._failures += 1
            if not self._warned:  # visible once per import: wrong model id, bad key, provider down
                log.warning("LLM call to %s failed (%s); using rules/templates", self.client.model, exc)
                self._warned = True
            if self._failures >= self.MAX_CONSECUTIVE_FAILURES:
                self.remaining = 0
            return None
        self._failures = 0
        self.used.append(result)
        return result

    def drain(self) -> list[LLMResult]:
        out, self.used = self.used, []
        return out
