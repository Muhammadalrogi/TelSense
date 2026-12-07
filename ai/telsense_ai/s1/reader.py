"""Import reader: CSV files (directory or .zip) → RawBundles + Catalog, per docs/DATA_IMPORT_FORMAT.md.

A missing required file/column rejects the whole import (`ImportFormatError`). Any other bad row is
skipped and reported as a `RowError`; the import continues. Feedback text is masked here, so raw
phone numbers/e-mails never reach storage.
"""

from __future__ import annotations

import csv
import io
import math
import re
import tempfile
import zipfile
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from pathlib import Path, PurePosixPath
from typing import Any

from ..models import (
    Base,
    Catalog,
    CompetitorOffer,
    Consent,
    FeedbackType,
    L10n,
    Provider,
    RawAddon,
    RawBillingRow,
    RawBundle,
    RawFeedback,
    RawUsageRow,
    TelecomPlan,
)
from ..regions import normalize_region
from .mask import mask_text

# ----------------------------------------------------------------------------- public types


class RowError(Base):
    file: str
    row: int  # 1-based line number including the header (0 = whole file)
    column: str | None
    reason: str


class ImportParseResult(Base):
    bundles: list[RawBundle]
    catalog: Catalog
    errors: list[RowError]
    warnings: list[RowError]
    files_received: list[str]
    rows_total: int
    rows_rejected: int


class ImportFormatError(Exception):
    code = "import_format_error"

    def __init__(self, message: L10n, file: str | None = None, column: str | None = None):
        super().__init__(message.en)
        self.message, self.file, self.column = message, file, column


# ----------------------------------------------------------------------------- format definition

REQUIRED_FILES = ("customers.csv", "subscriptions.csv", "usage_daily.csv", "plans.csv")
OPTIONAL_FILES = ("billing.csv", "addons.csv", "feedback.csv", "competitor_offers.csv")
REQUIRED_COLUMNS: dict[str, tuple[str, ...]] = {
    "customers.csv": ("customer_id", "region", "tenure_months"),
    "subscriptions.csv": ("customer_id", "plan_id", "start_date", "cycle_start_day"),
    "usage_daily.csv": ("customer_id", "date"),
    "plans.csv": ("plan_id", "name_en", "monthly_price_sar"),
    "billing.csv": ("customer_id", "cycle_start", "cycle_end", "plan_charge_sar"),
    "addons.csv": ("customer_id", "name", "data_gb", "price_sar", "purchased_at"),
    "feedback.csv": ("customer_id", "type", "text", "received_at"),
    "competitor_offers.csv": (
        "offer_id",
        "provider",
        "plan_name",
        "monthly_price_sar",
        "source_url",
        "last_verified_at",
    ),
}
COMPETITOR_PROVIDERS = {Provider.stc, Provider.mobily, Provider.zain, Provider.mvno_other}
CYCLE_DAY_MIN, CYCLE_DAY_MAX = 1, 28
DEFAULT_VALID_FROM = date(2000, 1, 1)
LIST_SEP = "|"
_TRUE, _FALSE = {"true", "1", "yes"}, {"false", "0", "no"}
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_IGNORED_ZIP_PREFIXES = ("__MACOSX/",)


# ----------------------------------------------------------------------------- cell parsing


class _Bad(Exception):
    def __init__(self, column: str | None, reason: str):
        super().__init__(reason)
        self.column, self.reason = column, reason


class _Row:
    def __init__(self, line: int, cells: dict[str, str]):
        self.line, self.cells = line, cells

    def text(self, col: str, required: bool = False) -> str | None:
        value = self.cells.get(col, "")
        if value == "":
            if required:
                raise _Bad(col, "required value is empty")
            return None
        return value

    def decimal(self, col: str, required: bool = False) -> float | None:
        raw = self.text(col, required)
        if raw is None:
            return None
        try:
            value = float(raw)
        except ValueError:
            raise _Bad(col, f"not a number: {raw!r}") from None
        if not math.isfinite(value):
            raise _Bad(col, f"not a number: {raw!r}")
        if value < 0:
            raise _Bad(col, "negative value")
        return value

    def integer(self, col: str, required: bool = False, lo: int = 0, hi: int | None = None) -> int | None:
        raw = self.text(col, required)
        if raw is None:
            return None
        try:
            value = int(raw)
        except ValueError:
            raise _Bad(col, f"not an integer: {raw!r}") from None
        if value < lo or (hi is not None and value > hi):
            raise _Bad(col, "negative value" if value < 0 else f"out of range {lo}-{hi}: {value}")
        return value

    def boolean(self, col: str, default: bool | None = None) -> bool | None:
        raw = self.text(col)
        if raw is None:
            return default
        low = raw.lower()
        if low in _TRUE:
            return True
        if low in _FALSE:
            return False
        raise _Bad(col, f"not a boolean (true/false/1/0/yes/no): {raw!r}")

    def day(self, col: str, required: bool = False) -> date | None:
        raw = self.text(col, required)
        if raw is None:
            return None
        try:
            if not _DATE_RE.match(raw):
                raise ValueError
            return date.fromisoformat(raw)
        except ValueError:
            raise _Bad(col, f"not a date (YYYY-MM-DD): {raw!r}") from None

    def timestamp(self, col: str, required: bool = False) -> datetime | None:
        raw = self.text(col, required)
        if raw is None:
            return None
        try:
            value = datetime.fromisoformat(raw.replace("Z", "+00:00").replace("z", "+00:00"))
        except ValueError:
            raise _Bad(col, f"not an ISO-8601 timestamp: {raw!r}") from None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value

    def enum(self, col: str, enum_cls, default=None, required: bool = False, allowed=None):
        raw = self.text(col, required)
        if raw is None:
            return default
        try:
            value = enum_cls(raw.lower())
        except ValueError:
            raise _Bad(col, f"unknown value: {raw!r}") from None
        if allowed is not None and value not in allowed:
            raise _Bad(col, f"not allowed here: {raw!r}")
        return value

    def items(self, col: str) -> list[str]:
        raw = self.text(col)
        return [x.strip() for x in raw.split(LIST_SEP) if x.strip()] if raw else []


# ----------------------------------------------------------------------------- reading files


@dataclass
class _State:
    errors: list[RowError] = field(default_factory=list)
    warnings: list[RowError] = field(default_factory=list)
    rows_total: int = 0
    rows_rejected: int = 0

    def reject(self, file: str, row: int, column: str | None, reason: str) -> None:
        self.rows_rejected += 1
        self.errors.append(RowError(file=file, row=row, column=column, reason=reason))

    def warn(self, file: str, row: int, column: str | None, reason: str) -> None:
        self.warnings.append(RowError(file=file, row=row, column=column, reason=reason))


def _format_error(en: str, ar: str, file: str | None = None, column: str | None = None) -> ImportFormatError:
    return ImportFormatError(L10n(ar=ar, en=en), file=file, column=column)


def _read_rows(path: Path, name: str) -> list[_Row]:
    try:
        text = path.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError:
        raise _format_error(
            f"{name} is not UTF-8 encoded", f"الملف {name} ليس بترميز UTF-8", file=name
        ) from None
    reader = csv.reader(io.StringIO(text, newline=""))
    try:
        header = [h.strip().lower() for h in next(reader)]
    except StopIteration:
        raise _format_error(f"{name} has no header row", f"الملف {name} بدون صف عناوين", file=name) from None
    missing = [c for c in REQUIRED_COLUMNS[name] if c not in header]
    if missing:
        raise _format_error(
            f"{name} is missing required column {missing[0]}",
            f"العمود الإلزامي {missing[0]} غير موجود في {name}",
            file=name,
            column=missing[0],
        )
    if name == "usage_daily.csv" and "data_mb" not in header and "data_gb" not in header:
        raise _format_error(
            "usage_daily.csv needs a data_mb or data_gb column",
            "الملف usage_daily.csv يحتاج عمود data_mb أو data_gb",
            file=name,
            column="data_mb|data_gb",
        )
    rows = []
    for values in reader:
        if not any(v.strip() for v in values):
            continue
        cells = {h: v.strip() for h, v in zip(header, values, strict=False) if h}
        rows.append(_Row(reader.line_num, cells))
    return rows


def _each(
    state: _State, name: str, rows: list[_Row], parse: Callable[[_Row], Any]
) -> Iterator[tuple[_Row, Any]]:
    """Count rows, run `parse`, report bad rows and yield the good ones."""
    state.rows_total += len(rows)
    for row in rows:
        try:
            yield row, parse(row)
        except _Bad as bad:
            state.reject(name, row.line, bad.column, bad.reason)


# ----------------------------------------------------------------------------- per-file parsers


def _plan(r: _Row) -> TelecomPlan:
    name_en = r.text("name_en", required=True)
    benefits_en, benefits_ar = r.items("benefits_en"), r.items("benefits_ar")
    return TelecomPlan(
        id=r.text("plan_id", required=True),
        provider=r.enum("provider", Provider, default=Provider.self_),
        name=L10n(en=name_en, ar=r.text("name_ar") or name_en),
        monthly_price_sar=r.decimal("monthly_price_sar", required=True),
        data_allowance_gb=r.decimal("data_allowance_gb"),
        voice_minutes=r.integer("voice_minutes"),
        benefits=[
            L10n(en=en, ar=benefits_ar[i] if i < len(benefits_ar) else en) for i, en in enumerate(benefits_en)
        ],
        is_internal=r.boolean("is_internal", default=True),
        valid_from=r.day("valid_from") or DEFAULT_VALID_FROM,
        valid_to=r.day("valid_to"),
        is_synthetic=r.boolean("is_synthetic", default=False),
    )


def _offer(r: _Row) -> CompetitorOffer:
    return CompetitorOffer(
        id=r.text("offer_id", required=True),
        provider=r.enum("provider", Provider, required=True, allowed=COMPETITOR_PROVIDERS),
        plan_name=r.text("plan_name", required=True),
        monthly_price_sar=r.decimal("monthly_price_sar", required=True),
        data_allowance_gb=r.decimal("data_allowance_gb"),
        benefits=r.items("benefits"),
        eligibility=r.text("eligibility") or "",
        valid_until=r.day("valid_until"),
        source_url=r.text("source_url", required=True),
        last_verified_at=r.timestamp("last_verified_at", required=True),
        is_synthetic=r.boolean("is_synthetic", default=False),
    )


def _customer(r: _Row) -> dict[str, Any]:
    region = r.text("region", required=True)
    if normalize_region(region) is None:
        raise _Bad("region", f"unknown region: {region!r}")
    language = (r.text("preferred_language") or "ar").lower()
    if language not in ("ar", "en"):
        raise _Bad("preferred_language", f"must be ar or en: {language!r}")
    return {
        "customer_id": r.text("customer_id", required=True),
        "region": region,
        "city": r.text("city") or "",
        "tenure_months": r.integer("tenure_months", required=True),
        "current_provider": r.enum("current_provider", Provider, default=Provider.self_),
        "previous_provider": r.enum("previous_provider", Provider),
        "ported_in": r.boolean("ported_in"),
        "preferred_language": language,
        "consent": Consent(
            sms=r.boolean("consent_sms", default=False),
            email=r.boolean("consent_email", default=False),
            app_push=r.boolean("consent_app_push", default=False),
        ),
        "is_synthetic": r.boolean("is_synthetic", default=False),
    }


def _usage(r: _Row) -> RawUsageRow:
    data_gb, data_mb = r.decimal("data_gb"), r.decimal("data_mb")
    if data_gb is None and data_mb is None:
        raise _Bad("data_mb", "data_mb or data_gb is required")
    return RawUsageRow(
        date=r.day("date", required=True),
        data_mb=None if data_gb is not None else data_mb,
        data_gb=data_gb,
        voice_minutes=r.integer("voice_minutes") or 0,
        sms_count=r.integer("sms_count") or 0,
        roaming_data_mb=r.decimal("roaming_data_mb") or 0.0,
    )


def _billing(r: _Row) -> RawBillingRow:
    start, end = r.day("cycle_start", required=True), r.day("cycle_end", required=True)
    if end < start:
        raise _Bad("cycle_end", "cycle_end is before cycle_start")
    return RawBillingRow(
        cycle_start=start,
        cycle_end=end,
        plan_charge_sar=r.decimal("plan_charge_sar", required=True),
        addon_charge_sar=r.decimal("addon_charge_sar") or 0.0,
    )


def _addon(r: _Row) -> RawAddon:
    return RawAddon(
        name=r.text("name", required=True),
        data_gb=r.decimal("data_gb", required=True),
        price_sar=r.decimal("price_sar", required=True),
        purchased_at=r.day("purchased_at", required=True),
    )


def _feedback(r: _Row) -> RawFeedback:
    return RawFeedback(
        feedback_id=r.text("feedback_id"),
        type=r.enum("type", FeedbackType, required=True),
        text=mask_text(r.text("text", required=True)),
        received_at=r.timestamp("received_at", required=True),
    )


# ----------------------------------------------------------------------------- source handling


def _safe_extract(zip_path: Path, dest: Path) -> None:
    try:
        with zipfile.ZipFile(zip_path) as zf:
            for info in zf.infolist():
                parts = PurePosixPath(info.filename).parts
                if (
                    info.filename.startswith(("/", "\\"))
                    or "\\" in info.filename
                    or ".." in parts
                    or (parts and ":" in parts[0])
                ):
                    raise _format_error(
                        f"unsafe path in zip: {info.filename}", f"مسار غير آمن داخل ملف ZIP: {info.filename}"
                    )
            zf.extractall(dest)
    except zipfile.BadZipFile:
        raise _format_error("the file is not a valid .zip", "الملف ليس ملف ZIP صالح") from None


def _csv_root(folder: Path) -> Path:
    """Folder holding the CSVs: the root, or a single top-level folder (zipped directory)."""
    entries = [p for p in folder.iterdir() if not p.name.startswith(_IGNORED_ZIP_PREFIXES[0].rstrip("/"))]
    if not any(p.is_file() for p in entries):
        dirs = [p for p in entries if p.is_dir()]
        if len(dirs) == 1:
            return dirs[0]
    return folder


def read_import(source: Path) -> ImportParseResult:
    """Read an import from a directory of CSVs or a .zip with the CSVs at its root."""
    source = Path(source)
    if source.is_file():
        with tempfile.TemporaryDirectory(prefix="telsense-import-") as tmp:
            _safe_extract(source, Path(tmp))
            return _read_folder(_csv_root(Path(tmp)))
    if source.is_dir():
        return _read_folder(source)
    raise _format_error(f"import source not found: {source}", f"مصدر الاستيراد غير موجود: {source}")


def _read_folder(folder: Path) -> ImportParseResult:
    state = _State()
    files = {p.name.lower(): p for p in folder.iterdir() if p.is_file()}
    known = set(REQUIRED_FILES) | set(OPTIONAL_FILES)
    for name in sorted(set(files) - known):
        state.warn(name, 0, None, "unknown file ignored")
    for name in REQUIRED_FILES:
        if name not in files:
            raise _format_error(
                f"required file {name} is missing", f"الملف الإلزامي {name} غير موجود", file=name
            )
    rows = {
        name: _read_rows(files[name], name) for name in (*REQUIRED_FILES, *OPTIONAL_FILES) if name in files
    }

    def keyed(name: str, parse, key: Callable[[Any], str]) -> dict[str, Any]:
        out: dict[str, Any] = {}
        for row, item in _each(state, name, rows.get(name, []), parse):
            k = key(item)
            if k in out:
                state.warn(name, row.line, None, f"duplicate {k}: last row wins")
            out[k] = item
        return out

    plans = keyed("plans.csv", _plan, lambda p: p.id)
    offers = keyed("competitor_offers.csv", _offer, lambda o: o.id)

    customers: dict[str, dict[str, Any]] = {}
    customer_lines: dict[str, int] = {}
    dropped: set[str] = set()  # customer ids whose own row was rejected: child rows skipped without noise
    state.rows_total += len(rows["customers.csv"])
    for row in rows["customers.csv"]:
        try:
            item = _customer(row)
        except _Bad as bad:
            state.reject("customers.csv", row.line, bad.column, bad.reason)
            if row.cells.get("customer_id"):
                dropped.add(row.cells["customer_id"])
            continue
        cid = item["customer_id"]
        if cid in customers:
            state.warn("customers.csv", row.line, None, f"duplicate {cid}: last row wins")
        customers[cid], customer_lines[cid] = item, row.line
        dropped.discard(cid)

    def child_owner(name: str, row: _Row) -> str | None:
        """customer_id of a child row if the customer is known; reports/rejects otherwise."""
        cid = row.cells.get("customer_id", "")
        if cid in customers:
            return cid
        if cid in dropped:
            state.rows_rejected += 1
        else:
            state.reject(
                name,
                row.line,
                "customer_id",
                f"unknown customer_id: {cid!r}" if cid else "required value is empty",
            )
        return None

    subscriptions: dict[str, dict[str, Any]] = {}
    state.rows_total += len(rows["subscriptions.csv"])
    for row in rows["subscriptions.csv"]:
        cid = child_owner("subscriptions.csv", row)
        if cid is None:
            continue
        try:
            plan_id = row.text("plan_id", required=True)
            if plan_id not in plans:
                raise _Bad("plan_id", f"unknown plan_id: {plan_id!r}")
            status = (row.text("status") or "active").lower()
            if status != "active":
                raise _Bad("status", f"unsupported status: {status!r} (only active)")
            sub = {
                "plan_id": plan_id,
                "subscription_start": row.day("start_date", required=True),
                "cycle_start_day": row.integer(
                    "cycle_start_day", required=True, lo=CYCLE_DAY_MIN, hi=CYCLE_DAY_MAX
                ),
            }
        except _Bad as bad:
            state.reject("subscriptions.csv", row.line, bad.column, bad.reason)
            continue
        if cid in subscriptions:
            state.warn(
                "subscriptions.csv", row.line, None, f"duplicate subscription for {cid}: last row wins"
            )
        subscriptions[cid] = sub

    for cid in [c for c in customers if c not in subscriptions]:
        state.reject(
            "customers.csv", customer_lines[cid], None, "no valid subscription; customer not imported"
        )
        del customers[cid]
        dropped.add(cid)

    def children(name: str, parse) -> dict[str, list[tuple[_Row, Any]]]:
        out: dict[str, list[tuple[_Row, Any]]] = {}
        state.rows_total += len(rows.get(name, []))
        for row in rows.get(name, []):
            cid = child_owner(name, row)
            if cid is None:
                continue
            try:
                out.setdefault(cid, []).append((row, parse(row)))
            except _Bad as bad:
                state.reject(name, row.line, bad.column, bad.reason)
        return out

    usage_rows = children("usage_daily.csv", _usage)
    billing_rows = children("billing.csv", _billing)
    addon_rows = children("addons.csv", _addon)
    feedback_rows = children("feedback.csv", _feedback)

    bundles = []
    for cid, info in customers.items():
        usage: dict[date, RawUsageRow] = {}
        for row, item in usage_rows.get(cid, []):
            if item.date in usage:
                state.warn("usage_daily.csv", row.line, "date", f"duplicate {cid} {item.date}: last row wins")
            usage[item.date] = item
        bundles.append(
            RawBundle(
                **info,
                **subscriptions[cid],
                usage=sorted(usage.values(), key=lambda u: u.date),
                billing=[item for _, item in billing_rows.get(cid, [])],
                addons=[item for _, item in addon_rows.get(cid, [])],
                feedback=[item for _, item in feedback_rows.get(cid, [])],
            )
        )

    return ImportParseResult(
        bundles=bundles,
        catalog=Catalog(plans=list(plans.values()), competitor_offers=list(offers.values())),
        errors=state.errors,
        warnings=state.warnings,
        files_received=sorted(set(files) & known),
        rows_total=state.rows_total,
        rows_rejected=state.rows_rejected,
    )
