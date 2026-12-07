"""Runs one customer through S1 → S2 → S3. Never raises: failures are recorded per stage."""

from __future__ import annotations

import time
from datetime import date

from .alerts import generate_alerts
from .config import Policy
from .llm.client import LLMSession
from .llm.enrich import enrich_explanation, enrich_feedback, enrich_notification
from .models import (
    Catalog,
    PipelineResult,
    RawBundle,
    RunStatus,
    SegmentCode,
    StageId,
    StageRecord,
)
from .s1.prepare import prepare
from .s2.analyze import analyze
from .s3.optimize import optimize
from .texts import notification_draft

STAGE_MODELS = {
    StageId.s1_preparation: "rules-v0",
    StageId.s2_needs_analysis: "template-v0",
    StageId.s3_offer_optimization: "template-v0",
}
STAGES = list(STAGE_MODELS)


def _record(
    stage: StageId,
    status: RunStatus,
    started: float | None = None,
    llm: LLMSession | None = None,
    accepted: bool = False,
    **extra,
) -> StageRecord:
    duration = int((time.perf_counter() - started) * 1000) if started is not None else 0
    model = STAGE_MODELS[stage]
    if llm is not None:
        used = llm.drain()  # real tokens spent in this stage, even if the answer was rejected
        extra |= {
            "tokens_in": sum(r.tokens_in for r in used),
            "tokens_out": sum(r.tokens_out for r in used),
            "cost_usd": round(sum(r.cost_usd for r in used), 6),
        }
        if accepted:
            model = llm.client.model
    return StageRecord(stage=stage, status=status, model=model, duration_ms=duration, **extra)


def run_customer(
    bundle: RawBundle,
    catalog: Catalog,
    policy: Policy,
    as_of: date,
    llm: LLMSession | None = None,
) -> PipelineResult:
    """`llm` (optional, #29): rewrite S1 extraction, S2 explanation and the top S3 message; any
    model problem keeps the rules/template output."""
    stages: list[StageRecord] = []
    profile = analysis = None
    recommendations, alerts = [], []

    def finish(status: RunStatus) -> PipelineResult:
        for stage in STAGES[len(stages) :]:
            stages.append(_record(stage, RunStatus.skipped, skip_reason="previous_stage_failed"))
        return PipelineResult(
            customer_id=bundle.customer_id,
            status=status,
            profile=profile,
            analysis=analysis,
            recommendations=recommendations,
            alerts=alerts,
            stages=stages,
        )

    started = time.perf_counter()
    try:
        profile = prepare(bundle, catalog, policy, as_of)
    except Exception as exc:  # noqa: BLE001 — a stage failure must never crash the run
        stages.append(_record(StageId.s1_preparation, RunStatus.failed, started, error=str(exc)))
        return finish(RunStatus.failed)
    accepted = False
    if llm is not None:
        profile, accepted = enrich_feedback(profile, llm)
    stages.append(_record(StageId.s1_preparation, RunStatus.success, started, llm, accepted))

    started = time.perf_counter()
    try:
        analysis = analyze(profile, policy, as_of)
    except Exception as exc:  # noqa: BLE001
        stages.append(_record(StageId.s2_needs_analysis, RunStatus.failed, started, error=str(exc)))
        return finish(RunStatus.failed)
    accepted = False
    if llm is not None and analysis.segment != SegmentCode.insufficient_data:
        analysis, accepted = enrich_explanation(profile, analysis, llm)
    stages.append(_record(StageId.s2_needs_analysis, RunStatus.success, started, llm, accepted))

    if analysis.segment == SegmentCode.insufficient_data:
        stages.append(
            _record(StageId.s3_offer_optimization, RunStatus.skipped, skip_reason="insufficient_data")
        )
        return finish(RunStatus.success)

    started = time.perf_counter()
    try:
        recs = optimize(profile, analysis, catalog, policy, as_of)
        if recs:
            recs[0] = recs[0].model_copy(update={"notification_draft": notification_draft(recs[0], profile)})
        found = generate_alerts(profile, analysis, recs, catalog, policy, as_of)
    except Exception as exc:  # noqa: BLE001
        stages.append(_record(StageId.s3_offer_optimization, RunStatus.failed, started, error=str(exc)))
        return finish(RunStatus.failed)
    accepted = False
    if llm is not None and recs:
        recs[0], accepted = enrich_notification(profile, recs[0], llm)
    recommendations, alerts = recs, found
    stages.append(_record(StageId.s3_offer_optimization, RunStatus.success, started, llm, accepted))
    return finish(RunStatus.success)
