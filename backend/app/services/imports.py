"""Import API logic (#B6): safe upload handling, background pipeline run, job/data-source JSON."""

from __future__ import annotations

import logging
import shutil
import stat
import zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

import anyio
from sqlalchemy import func, select
from telsense_ai.config import load_policy
from telsense_ai.ids import new_id

from .. import db as dbmod
from ..api.common import iso
from ..errors import ApiError
from ..settings import get_settings
from ..tables import (
    CompetitorOfferRow,
    CustomerRow,
    ImportJobRow,
    PlanRow,
    utcnow,
)
from .orchestrator import (
    MAX_STORED_ERRORS,
    ImportParseResult,
    finish_import_job,
    run_import,
)

log = logging.getLogger("telsense.imports")

MAX_FILES = 50
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_UNZIPPED_BYTES = 100 * 1024 * 1024
MAX_ZIP_ENTRIES = 200
CHUNK = 1024 * 1024

DATA_SOURCES = (
    "customers",
    "subscriptions",
    "usage_daily",
    "billing",
    "addons",
    "feedback",
    "plans",
    "competitor_offers",
)
TOP_ISSUES = 5


def validation_error(en: str, ar: str) -> ApiError:
    return ApiError(400, "validation_error", en, ar)


# ----------------------------------------------------------------------------- upload handling


def extract_zip_safely(zip_path: Path, dest: Path) -> None:
    """Extract only CSVs, flattened by base name. Rejects `..`, absolute paths, symlinks, huge archives."""
    try:
        zf = zipfile.ZipFile(zip_path)
    except zipfile.BadZipFile:
        raise validation_error(
            "The uploaded file is not a valid ZIP archive.",
            "الملف المرفوع ليس أرشيف ZIP صالحًا.",
        ) from None
    with zf:
        infos = zf.infolist()
        if len(infos) > MAX_ZIP_ENTRIES:
            raise validation_error(
                "The ZIP has too many entries.", "الأرشيف يحتوي ملفات كثيرة جدًا."
            )
        total = 0
        for info in infos:
            name = info.filename.replace("\\", "/")
            parts = PurePosixPath(name).parts
            if name.startswith("/") or (parts and ":" in parts[0]) or ".." in parts:
                raise validation_error(
                    f"Unsafe path in ZIP: {info.filename!r}.",
                    "مسار غير آمن داخل الأرشيف.",
                )
            if stat.S_ISLNK(info.external_attr >> 16):
                raise validation_error(
                    f"Symbolic links are not allowed in ZIP: {info.filename!r}.",
                    "الروابط الرمزية غير مسموحة داخل الأرشيف.",
                )
            if (
                info.is_dir()
                or not name.lower().endswith(".csv")
                or name.startswith("__MACOSX/")
            ):
                continue
            total += info.file_size
            if total > MAX_UNZIPPED_BYTES:
                raise validation_error(
                    "The ZIP is too large once extracted.",
                    "حجم الأرشيف بعد الفك كبير جدًا.",
                )
            target = dest / PurePosixPath(name).name.lower()
            with zf.open(info) as src, open(target, "wb") as out:
                written = 0
                while chunk := src.read(CHUNK):
                    written += len(chunk)
                    if written > info.file_size:  # header lied about the size
                        raise validation_error(
                            "Corrupt ZIP entry.", "ملف تالف داخل الأرشيف."
                        )
                    out.write(chunk)


async def save_uploads(files, upload_dir: Path, import_dir: Path) -> None:
    """Validate and store the uploaded files; leaves the CSVs to read in `import_dir`."""
    if not files or len(files) > MAX_FILES:
        raise validation_error(
            f"Send between 1 and {MAX_FILES} files in the `files` field.",
            f"أرسل من 1 إلى {MAX_FILES} ملفًا في الحقل files.",
        )
    total = 0
    saved: list[tuple[Path, str]] = []
    for i, f in enumerate(files):
        base = PurePosixPath((f.filename or "").replace("\\", "/")).name.lower()
        ext = base.rsplit(".", 1)[-1] if "." in base else ""
        if ext not in ("csv", "zip"):
            raise validation_error(
                f"Only .zip or .csv files are accepted: {base or '(no name)'!r}.",
                "يُقبل فقط ملفات .zip أو .csv.",
            )
        path = upload_dir / f"{i}.upload"
        async with await anyio.open_file(path, "wb") as out:
            while chunk := await f.read(CHUNK):
                total += len(chunk)
                if total > MAX_UPLOAD_BYTES:
                    raise validation_error(
                        "Upload exceeds the 20 MB limit.",
                        "حجم الرفع يتجاوز الحد 20 ميغابايت.",
                    )
                await out.write(chunk)
        saved.append((path, base))
    zips = [p for p, base in saved if base.endswith(".zip")]
    if zips and len(saved) > 1:
        raise validation_error(
            "Send either a single .zip or several .csv files, not both.",
            "أرسل ملف .zip واحدًا أو عدة ملفات .csv وليس الاثنين معًا.",
        )
    if zips:
        extract_zip_safely(zips[0], import_dir)
    else:
        for path, base in saved:
            shutil.copyfile(path, import_dir / base)


# ----------------------------------------------------------------------------- jobs


def record_failed_job(
    db, message: str, file: str | None, column: str | None, user_id: str
) -> None:
    now = utcnow()
    db.add(
        ImportJobRow(
            id=new_id("IMP"),
            status="failed",
            files_received=[],
            errors=[
                {"file": file or "", "row": 0, "column": column, "reason": message}
            ],
            created_by=user_id,
            started_at=now,
            finished_at=now,
        )
    )
    db.commit()


def run_job(job_id: str, parsed: ImportParseResult) -> None:
    """Background task: own DB session; any unexpected failure marks the job `failed`."""
    settings = get_settings()
    with dbmod.SessionLocal() as db:
        try:
            stats = run_import(
                db,
                parsed,
                job_id,
                settings.as_of_date,
                load_policy(settings.policy_path),
            )
            finish_import_job(db, job_id, stats)
        except Exception as exc:
            log.exception("import %s failed", job_id)
            db.rollback()
            job = db.get(ImportJobRow, job_id)
            if job is not None:
                job.status = "failed"
                job.finished_at = utcnow()
                if len(job.errors) < MAX_STORED_ERRORS:
                    job.errors = [
                        *job.errors,
                        {"file": "", "row": 0, "column": None, "reason": str(exc)},
                    ]
                db.commit()


def job_json(job: ImportJobRow) -> dict:
    return {
        "id": job.id,
        "status": job.status,
        "filesReceived": job.files_received or [],
        "rowsTotal": job.rows_total,
        "rowsRejected": job.rows_rejected,
        "errors": (job.errors or [])[:MAX_STORED_ERRORS],
        "customersImported": job.customers_imported,
        "customersAnalyzed": job.customers_analyzed,
        "startedAt": iso(job.started_at),
        "finishedAt": iso(job.finished_at),
        "createdBy": job.created_by,
    }


# ----------------------------------------------------------------------------- data sources

_RAW_KEY = {
    "usage_daily": "usage",
    "billing": "billing",
    "addons": "addons",
    "feedback": "feedback",
}


def data_sources_json(db) -> dict:
    last = db.scalar(
        select(func.max(ImportJobRow.finished_at)).where(
            ImportJobRow.status == "completed"
        )
    )
    customers = db.execute(select(CustomerRow.raw, CustomerRow.profile)).all()
    counts = {
        "customers": len(customers),
        "subscriptions": sum(1 for raw, _ in customers if (raw or {}).get("planId")),
        "plans": db.scalar(select(func.count()).select_from(PlanRow)) or 0,
        "competitor_offers": db.scalar(
            select(func.count()).select_from(CompetitorOfferRow)
        )
        or 0,
    }
    for name, key in _RAW_KEY.items():
        counts[name] = sum(len((raw or {}).get(key) or []) for raw, _ in customers)

    completeness, issues = [], Counter()
    for _, profile in customers:
        quality = (profile or {}).get("dataQuality") or {}
        if "completenessPct" in quality:
            completeness.append(quality["completenessPct"])
        issues.update(quality.get("issues") or [])
    avg_customers = (
        round(sum(completeness) / len(completeness), 1) if completeness else 0.0
    )
    top_issues = [i for i, _ in issues.most_common(TOP_ISSUES)]

    sources = []
    for name in DATA_SOURCES:
        derived = name not in ("plans", "competitor_offers")
        sources.append(
            {
                "name": name,
                "records": counts[name],
                "lastImportedAt": iso(last),
                "completenessPct": avg_customers if derived else 100.0,
                "issues": top_issues if derived else [],
            }
        )
    avg = round(sum(s["completenessPct"] for s in sources) / len(sources), 1)
    return {"sources": sources, "avgCompletenessPct": avg}
