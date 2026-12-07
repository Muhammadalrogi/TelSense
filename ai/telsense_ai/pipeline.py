"""Runs one customer through S1 → S2 → S3. Never raises: failures are recorded per stage."""

from __future__ import annotations

import time
from datetime import date

from .alerts import generate_alerts
from .config import Policy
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


def _record(stage: StageId, status: RunStatus, started: float | None = None, **extra) -> StageRecord:
    duration = int((time.perf_counter() - started) * 1000) if started is not None else 0
    return StageRecord(stage=stage, status=status, model=STAGE_MODELS[stage], duration_ms=duration, **extra)


def run_customer(bundle: RawBundle, catalog: Catalog, policy: Policy, as_of: date) -> PipelineResult:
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
    stages.append(_record(StageId.s1_preparation, RunStatus.success, started))

    started = time.perf_counter()
    try:
        analysis = analyze(profile, policy, as_of)
    except Exception as exc:  # noqa: BLE001
        stages.append(_record(StageId.s2_needs_analysis, RunStatus.failed, started, error=str(exc)))
        return finish(RunStatus.failed)
    stages.append(_record(StageId.s2_needs_analysis, RunStatus.success, started))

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
    recommendations, alerts = recs, found
    stages.append(_record(StageId.s3_offer_optimization, RunStatus.success, started))
    return finish(RunStatus.success)
