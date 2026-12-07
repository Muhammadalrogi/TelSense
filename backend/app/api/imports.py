"""Routes: /api/imports/*, /api/data-sources (#B6). Router is registered (and auth-protected) in app/main.py."""

import tempfile
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, File, UploadFile
from sqlalchemy import select
from telsense_ai.s1.reader import ImportFormatError, read_import

from ..auth import CurrentUser
from ..db import DbSession
from ..errors import ApiError
from ..services import imports as svc
from ..services.orchestrator import start_import_job
from ..tables import ImportJobRow
from .common import Page, get_or_404, page_response, paginate

router = APIRouter(tags=["imports"])


@router.post("/imports", status_code=202)
async def create_import(
    files: Annotated[list[UploadFile], File()],
    background: BackgroundTasks,
    db: DbSession,
    user: CurrentUser,
) -> dict:
    with tempfile.TemporaryDirectory(prefix="telsense-upload-") as tmp:
        upload_dir, import_dir = Path(tmp, "upload"), Path(tmp, "import")
        upload_dir.mkdir()
        import_dir.mkdir()
        await svc.save_uploads(files, upload_dir, import_dir)
        try:
            parsed = read_import(import_dir)
        except ImportFormatError as e:
            where = ", ".join(x for x in (e.file, e.column) if x)
            en = f"{e.message.en} ({where})" if where else e.message.en
            ar = f"{e.message.ar} ({where})" if where else e.message.ar
            svc.record_failed_job(db, e.message.en, e.file, e.column, user.id)
            raise ApiError(400, "import_format_error", en, ar) from None
    job = start_import_job(db, parsed, created_by=user.id)
    background.add_task(svc.run_job, job.id, parsed)
    return svc.job_json(job)


@router.get("/imports")
def list_imports(db: DbSession, page: Page) -> dict:
    stmt = select(ImportJobRow).order_by(
        ImportJobRow.started_at.desc(), ImportJobRow.id.desc()
    )
    rows, total = paginate(db, stmt, page)
    return page_response([svc.job_json(r) for r in rows], total, page)


@router.get("/imports/{import_id}")
def get_import(import_id: str, db: DbSession) -> dict:
    return svc.job_json(
        get_or_404(db, ImportJobRow, import_id, "Import", "عملية الاستيراد")
    )


@router.get("/data-sources")
def data_sources(db: DbSession) -> dict:
    return svc.data_sources_json(db)
