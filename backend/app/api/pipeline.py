"""Routes: /api/pipeline/runs (#B10). Tokens and cost are what the run really used (0 while LLM_MODE=off)."""

from fastapi import APIRouter
from sqlalchemy import select

from ..db import DbSession
from ..tables import CustomerRow, PipelineRunRow
from .common import Page, get_or_404, iso, page_response, paginate

router = APIRouter(tags=["pipeline"])


def run_json(r: PipelineRunRow) -> dict:
    return {
        "id": r.id,
        "customerId": r.customer_id,
        "importId": r.import_id,
        "status": r.status,
        "stages": r.stages,
        "startedAt": iso(r.started_at),
        "finishedAt": iso(r.finished_at),
        "totalDurationMs": r.total_duration_ms,
        "totalTokens": r.total_tokens,
        "totalCostUsd": r.total_cost_usd,
    }


@router.get("/pipeline/runs")
def list_runs(db: DbSession, page: Page, status: str | None = None) -> dict:
    stmt = select(PipelineRunRow)
    if status:
        stmt = stmt.where(PipelineRunRow.status == status)
    stmt = stmt.order_by(PipelineRunRow.started_at.desc(), PipelineRunRow.id.desc())
    rows, total = paginate(db, stmt, page)
    return page_response([run_json(r) for r in rows], total, page)


@router.get("/pipeline/runs/{run_id}")
def get_run(run_id: str, db: DbSession) -> dict:
    run = get_or_404(db, PipelineRunRow, run_id, "Pipeline run", "تشغيل المعالجة")
    customer = db.get(CustomerRow, run.customer_id)
    return {**run_json(run), "customerSegment": customer.segment if customer else None}
