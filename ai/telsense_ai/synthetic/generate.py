"""Synthetic operator export generator (#12).

Writes the 8 import CSVs exactly as docs/DATA_IMPORT_FORMAT.md describes, so demo data goes through the
same importer as a real operator file. Deterministic: same arguments -> byte-identical files
(random.Random(seed), no clock). Every customer and offer is fictitious and flagged is_synthetic.

CLI:
    python -m telsense_ai.synthetic.generate --out data/seed --customers 500 --seed 42
    python -m telsense_ai.synthetic.generate --live-pack --out data/live
"""

from __future__ import annotations

import argparse
import csv
import random
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

from ..models import RegionId, SegmentCode
from ..regions import REGIONS
from .catalog import (
    COMPETITOR_OFFERS,
    PLAN_BY_ID,
    PLAN_WEIGHTS,
    PLANS,
    VERIFIED_AT,
    offer_url,
    plan_name,
)
from .texts import FAKE_PHONE, FEEDBACK, PHONE_SUFFIX_AR, PHONE_SUFFIX_EN

AS_OF = date(2026, 12, 7)
HISTORY_DAYS = 90
MB_PER_GB = 1024
CLOSED_CYCLES = 3
CYCLE_DAYS = 30  # A = allowance / 30 per day (#12)

# ------------------------------------------------------------------ golden customers (fixed, not random)

GOLDEN_CUSTOMERS: dict[str, SegmentCode] = {
    "CUS-000123": SegmentCode.upgrade_required,
    "CUS-000245": SegmentCode.downgrade_opportunity,
    "CUS-000310": SegmentCode.optimal_plan,
    "CUS-000404": SegmentCode.insufficient_data,
}
GOLDEN_LIVE: dict[str, SegmentCode] = {
    "CUS-900001": SegmentCode.upgrade_required,
    "CUS-900002": SegmentCode.downgrade_opportunity,
}
GOLDEN_EXPECTATIONS: dict[str, dict] = {
    "CUS-000123": {"best": "personalized_addon", "alternative": "upgrade_plan"},
    "CUS-000245": {"best": "downgrade_plan", "targetPlanId": "PLN-050"},
    "CUS-000310": {"alertTypes": ["competitor_offer"], "competitorOfferId": "OFR-C-0042"},
    "CUS-000404": {"recommendations": 0},
}

# ------------------------------------------------------------------ scenario mix (#12 table)

SCENARIO_SHARES: dict[str, float] = {
    "depletion": 0.10,
    "addons": 0.07,
    "spike": 0.06,
    "optimal": 0.45,
    "optimal_competitor": 0.05,
    "downgrade": 0.20,
    "insufficient": 0.07,
}
EXPECTED_SEGMENT: dict[str, SegmentCode] = {
    "depletion": SegmentCode.upgrade_required,
    "addons": SegmentCode.upgrade_required,
    "spike": SegmentCode.upgrade_required,
    "optimal": SegmentCode.optimal_plan,
    "optimal_competitor": SegmentCode.optimal_plan,
    "downgrade": SegmentCode.downgrade_opportunity,
    "insufficient": SegmentCode.insufficient_data,
}

REGION_WEIGHTS: dict[RegionId, float] = {
    RegionId.riyadh: 0.25, RegionId.makkah: 0.20, RegionId.eastern: 0.15, RegionId.madinah: 0.08,
    RegionId.asir: 0.06, RegionId.qassim: 0.05, RegionId.jazan: 0.05, RegionId.tabuk: 0.03,
    RegionId.hail: 0.03, RegionId.najran: 0.03, RegionId.jawf: 0.03, RegionId.northern: 0.02,
    RegionId.bahah: 0.02,
}
CITIES: dict[RegionId, list[str]] = {
    RegionId.riyadh: ["Riyadh", "Al Kharj"], RegionId.makkah: ["Jeddah", "Makkah", "Taif"],
    RegionId.eastern: ["Dammam", "Khobar", "Al Ahsa"], RegionId.madinah: ["Madinah", "Yanbu"],
    RegionId.asir: ["Abha", "Khamis Mushait"], RegionId.qassim: ["Buraydah", "Unaizah"],
    RegionId.jazan: ["Jazan"], RegionId.tabuk: ["Tabuk"], RegionId.hail: ["Hail"],
    RegionId.najran: ["Najran"], RegionId.jawf: ["Sakaka"], RegionId.northern: ["Arar"],
    RegionId.bahah: ["Al Bahah"],
}

# scenario-specific constants (#12)
WEEKEND_UPLIFT = 1.10            # Fri/Sat
DAILY_NOISE = 0.15               # ±15 %
SPIKE_BASELINE, SPIKE_FACTOR, SPIKE_DAYS = 0.7, 2.0, 7
SPIKE_ELAPSED_DAYS = (9, 15)     # cycle day chosen so the spike lands early in the cycle (keeps fit >= 1)
ADDON_GB, ADDON_PRICE = 10, 30
FEEDBACK_SHARE, FEEDBACK_AR_SHARE, FEEDBACK_PHONE_SHARE = 0.30, 0.70, 0.05
ROAMING_SHARE = 0.05


# ------------------------------------------------------------------ data holders


@dataclass
class SyntheticCustomer:
    customer_id: str
    scenario: str
    region_id: RegionId
    region_text: str
    city: str
    tenure_months: int
    plan_id: str
    cycle_start_day: int
    start_date: date
    usage_mb: list[tuple[date, int]] = field(default_factory=list)
    roaming_mb: dict[date, int] = field(default_factory=dict)
    addons: list[tuple[date, float, float]] = field(default_factory=list)  # (purchased_at, gb, price)
    feedback: list[tuple[str, str, str]] = field(default_factory=list)  # (type, text, received_at)
    ported_in: bool = False
    previous_provider: str = ""
    language: str = "ar"
    consent: tuple[bool, bool, bool] = (True, False, True)  # sms, email, app_push

    @property
    def expected_segment(self) -> SegmentCode:
        return EXPECTED_SEGMENT[self.scenario]


# ------------------------------------------------------------------ date helpers


def _add_months(d: date, months: int, day: int) -> date:
    m = d.month - 1 + months
    return date(d.year + m // 12, m % 12 + 1, day)  # day is 1..28, always valid


def current_cycle_start(cycle_start_day: int, as_of: date) -> date:
    start = date(as_of.year, as_of.month, cycle_start_day)
    return start if start <= as_of else _add_months(start, -1, cycle_start_day)


def closed_cycles(cycle_start_day: int, as_of: date, n: int = CLOSED_CYCLES) -> list[tuple[date, date]]:
    """The n billing cycles before the current one, oldest first, as (start, end inclusive)."""
    cur = current_cycle_start(cycle_start_day, as_of)
    out = []
    for k in range(n, 0, -1):
        start = _add_months(cur, -k, cycle_start_day)
        end = _add_months(cur, -k + 1, cycle_start_day) - timedelta(days=1)
        out.append((start, end))
    return out


def _gb_to_mb(gb: float) -> int:
    return int(round(gb * MB_PER_GB))


def _weekend(d: date) -> bool:
    return d.weekday() in (4, 5)  # Friday, Saturday


def _fmt(x: float | int | None) -> str:
    if x is None:
        return ""
    return str(int(x)) if float(x).is_integer() else f"{x:.2f}".rstrip("0").rstrip(".")


# ------------------------------------------------------------------ random customers


def _scenario_list(n: int, rng: random.Random) -> list[str]:
    counts = {s: round(share * n) for s, share in SCENARIO_SHARES.items()}
    diff = n - sum(counts.values())
    counts["optimal"] += diff  # absorb rounding in the largest bucket
    out = [s for s, c in counts.items() for _ in range(c)]
    rng.shuffle(out)
    return out


def _pick_plan(scenario: str, rng: random.Random) -> str:
    if scenario == "optimal_competitor":
        return rng.choice(["PLN-050", "PLN-100", "PLN-150", "PLN-200"])
    ids = [p for p in PLAN_WEIGHTS if scenario == "optimal" or p != "PLN-UNL"]
    return rng.choices(ids, weights=[PLAN_WEIGHTS[p] for p in ids])[0]


def _region(rng: random.Random, english_only: bool = False) -> tuple[RegionId, str, str]:
    rid = rng.choices(list(REGION_WEIGHTS), weights=list(REGION_WEIGHTS.values()))[0]
    r = rng.random()
    if english_only or r < 0.70:
        text = REGIONS[rid].en
    elif r < 0.90:
        text = REGIONS[rid].ar
    else:
        text = rid.value
    return rid, text, rng.choice(CITIES[rid])


def _daily(base_gb: float, d: date, rng: random.Random) -> float:
    v = base_gb * rng.uniform(1 - DAILY_NOISE, 1 + DAILY_NOISE)
    return v * WEEKEND_UPLIFT if _weekend(d) else v


def _usage(c: SyntheticCustomer, rng: random.Random, as_of: date, factor: float | None = None) -> None:
    allowance = PLAN_BY_ID[c.plan_id][1]
    s = c.scenario
    if allowance is None:  # unlimited: 60–250 GB per month, scenario optimal
        a, f = rng.uniform(60, 250) / CYCLE_DAYS, 1.0
    else:
        a = allowance / CYCLE_DAYS
        f = factor if factor is not None else {
            "depletion": lambda: rng.uniform(1.15, 1.40),
            "addons": lambda: rng.uniform(0.95, 1.05),
            "spike": lambda: SPIKE_BASELINE,
            "optimal": lambda: rng.uniform(0.55, 0.90),
            "optimal_competitor": lambda: rng.uniform(0.55, 0.75),  # stays within the cheaper offer's allowance
            "downgrade": lambda: rng.uniform(0.10, 0.45),
            "insufficient": lambda: rng.uniform(0.40, 0.90),
        }[s]()
    days = rng.randint(5, 25) if s == "insufficient" else HISTORY_DAYS
    first = as_of - timedelta(days=days)
    spike_from = as_of - timedelta(days=SPIKE_DAYS)
    d = first
    while d < as_of:
        base = a * f * (SPIKE_FACTOR if s == "spike" and d >= spike_from else 1.0)
        c.usage_mb.append((d, _gb_to_mb(_daily(base, d, rng))))
        d += timedelta(days=1)
    if s == "insufficient":
        c.start_date = first


def _addons(c: SyntheticCustomer, rng: random.Random, as_of: date) -> None:
    cycles = closed_cycles(c.cycle_start_day, as_of)
    for start, end in sorted(rng.sample(cycles, 2)):
        bought = min(end, start + timedelta(days=rng.randint(15, 25)))
        c.addons.append((bought, ADDON_GB, ADDON_PRICE))


def _feedback(c: SyntheticCustomer, rng: random.Random, as_of: date) -> None:
    options = FEEDBACK[c.scenario]
    for _ in range(rng.randint(1, 2)):
        type_, ar, en = rng.choice(options)
        arabic = rng.random() < FEEDBACK_AR_SHARE
        text = ar if arabic else en
        if rng.random() < FEEDBACK_PHONE_SHARE:
            text += (PHONE_SUFFIX_AR if arabic else PHONE_SUFFIX_EN).format(phone=FAKE_PHONE)
        when = as_of - timedelta(days=rng.randint(1, 60))
        c.feedback.append((type_, text, f"{when.isoformat()}T{rng.randint(7, 22):02d}:{rng.randint(0, 59):02d}:00Z"))


def _roaming(c: SyntheticCustomer, rng: random.Random, as_of: date) -> None:
    start = as_of - timedelta(days=rng.randint(7, 30))
    for i in range(rng.randint(3, 6)):
        d = start + timedelta(days=i)
        if d < as_of:
            c.roaming_mb[d] = rng.randint(200, 900)


def _random_customer(cid: str, scenario: str, rng: random.Random, as_of: date, *,
                     plan_id: str | None = None, factor: float | None = None,
                     region: tuple[RegionId, str, str] | None = None, english_regions: bool = False) -> SyntheticCustomer:
    rid, rtext, city = region or _region(rng, english_regions)
    plan = plan_id or _pick_plan(scenario, rng)
    if scenario == "spike":
        cycle_day = (as_of - timedelta(days=rng.randint(*SPIKE_ELAPSED_DAYS))).day
    else:
        cycle_day = rng.randint(1, 28)
    insufficient = scenario == "insufficient"
    tenure = 0 if insufficient else rng.randint(4, 120)
    start = _add_months(current_cycle_start(cycle_day, as_of), -tenure, cycle_day)
    ported = rng.random() < 0.10
    c = SyntheticCustomer(
        customer_id=cid, scenario=scenario, region_id=rid, region_text=rtext, city=city,
        tenure_months=tenure, plan_id=plan, cycle_start_day=cycle_day, start_date=start,
        ported_in=ported, previous_provider=rng.choice(["stc", "mobily", "zain"]) if ported else "",
        language="ar" if rng.random() < 0.80 else "en",
        consent=(rng.random() < 0.90, rng.random() < 0.50, rng.random() < 0.70),
    )
    _usage(c, rng, as_of, factor)
    if scenario == "addons":
        _addons(c, rng, as_of)
    if rng.random() < FEEDBACK_SHARE:
        _feedback(c, rng, as_of)
    if not insufficient and rng.random() < ROAMING_SHARE:
        _roaming(c, rng, as_of)
    return c


# ------------------------------------------------------------------ golden customers


def _pattern(i: int) -> float:
    """Small fixed weekly wobble for golden customers (deterministic, no RNG)."""
    return (1.00, 0.97, 1.02, 0.99, 1.04, 1.03, 0.95)[i % 7]


def _golden(as_of: date) -> list[SyntheticCustomer]:
    first = as_of - timedelta(days=HISTORY_DAYS)
    days = [first + timedelta(days=i) for i in range(HISTORY_DAYS)]

    # CUS-000123 — Riyadh, PLN-150, cycle day 21; current cycle 97.5 GB in 16 days (~6.0 GB/day lately).
    c123 = SyntheticCustomer("CUS-000123", "addons", RegionId.riyadh, "Riyadh", "Riyadh", 26, "PLN-150", 21,
                             date(2024, 10, 21), language="ar", consent=(True, True, False))
    cur_start = current_cycle_start(21, as_of)
    current_days = [d for d in days if d >= cur_start]
    target_mb = _gb_to_mb(97.5)
    head = [_gb_to_mb(6.5)] * 2  # first two days a bit higher
    rest_total, rest_n = target_mb - sum(head), len(current_days) - 2
    rest = [rest_total // rest_n + (1 if i < rest_total % rest_n else 0) for i in range(rest_n)]
    current_mb = head + rest
    for i, d in enumerate(days):
        if d >= cur_start:
            c123.usage_mb.append((d, current_mb[current_days.index(d)]))
        else:
            c123.usage_mb.append((d, _gb_to_mb(5.8 * _pattern(i))))  # ≈ 174 GB per earlier cycle
    c123.addons = [(date(2026, 10, 15), ADDON_GB, ADDON_PRICE), (date(2026, 11, 15), ADDON_GB, ADDON_PRICE)]
    c123.feedback = [("complaint", "الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات", "2026-11-28T18:05:00Z")]

    # CUS-000245 — Makkah (written in Arabic), PLN-100 at 200 SAR, ~0.67 GB/day (≈ 20 GB per cycle).
    c245 = SyntheticCustomer("CUS-000245", "downgrade", RegionId.makkah, "مكة", "Makkah", 40, "PLN-100", 5,
                             date(2023, 8, 5), language="ar", consent=(True, False, True))
    c245.usage_mb = [(d, _gb_to_mb(0.67 * _pattern(i))) for i, d in enumerate(days)]
    c245.feedback = [("complaint", "أدفع على باقة كبيرة وما أستخدم نصها", "2026-11-30T10:15:00Z")]

    # CUS-000310 — Eastern, PLN-050 at 100 SAR, ~1.2 GB/day; OFR-C-0042 (120 GB / 75 SAR) fits and is 25 % cheaper.
    c310 = SyntheticCustomer("CUS-000310", "optimal_competitor", RegionId.eastern, "Eastern Province", "Dammam", 18,
                             "PLN-050", 10, date(2025, 6, 10), language="en", consent=(True, True, True))
    c310.usage_mb = [(d, _gb_to_mb(1.2 * _pattern(i))) for i, d in enumerate(days)]

    # CUS-000404 — Qassim, PLN-025, port-in from zain, only 12 days of usage; feedback has a phone to mask.
    c404 = SyntheticCustomer("CUS-000404", "insufficient", RegionId.qassim, "Qassim", "Buraydah", 0, "PLN-025", 25,
                             as_of - timedelta(days=12), ported_in=True, previous_provider="zain",
                             language="ar", consent=(True, False, False))
    c404.usage_mb = [(as_of - timedelta(days=12 - i), _gb_to_mb(0.8 * _pattern(i))) for i in range(12)]
    c404.feedback = [("general", "مشترك جديد، أبي أعرف وش الباقة المناسبة لي" + PHONE_SUFFIX_AR.format(phone=FAKE_PHONE),
                      "2026-12-03T12:00:00Z")]
    return [c123, c245, c310, c404]


# ------------------------------------------------------------------ public API


def build_customers(customers: int = 500, seed: int = 42, as_of: date = AS_OF) -> list[SyntheticCustomer]:
    """Golden customers + random ones, sorted by id. Golden customers are always included."""
    rng = random.Random(seed)
    golden = _golden(as_of)
    n_random = max(0, customers - len(golden))
    golden_ids = {g.customer_id for g in golden}
    ids, k = [], 1
    while len(ids) < n_random:
        cid = f"CUS-{k:06d}"
        if cid not in golden_ids:
            ids.append(cid)
        k += 1
    scenarios = _scenario_list(n_random, rng)
    out = golden + [_random_customer(cid, s, rng, as_of) for cid, s in zip(ids, scenarios)]
    return sorted(out, key=lambda c: c.customer_id)


def _write(path: Path, header: list[str], rows: list[list]) -> None:
    with path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)


def _write_all(out_dir: Path, people: list[SyntheticCustomer], as_of: date,
               extra_usage: list[list] | None = None) -> Path:
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    b = lambda v: "true" if v else "false"  # noqa: E731

    _write(out_dir / "customers.csv",
           ["customer_id", "region", "city", "tenure_months", "current_provider", "previous_provider", "ported_in",
            "preferred_language", "consent_sms", "consent_email", "consent_app_push", "is_synthetic"],
           [[c.customer_id, c.region_text, c.city, c.tenure_months, "self", c.previous_provider, b(c.ported_in),
             c.language, b(c.consent[0]), b(c.consent[1]), b(c.consent[2]), "true"] for c in people])

    _write(out_dir / "subscriptions.csv", ["customer_id", "plan_id", "start_date", "cycle_start_day", "status"],
           [[c.customer_id, c.plan_id, c.start_date.isoformat(), c.cycle_start_day, "active"] for c in people])

    usage_rows: list[list] = []
    for c in people:
        rng_v = random.Random(c.customer_id)  # voice/sms detail: stable per customer, independent of mix
        for d, mb in c.usage_mb:
            usage_rows.append([c.customer_id, d.isoformat(), mb, "", rng_v.randint(5, 60), rng_v.randint(0, 4),
                               c.roaming_mb.get(d, 0)])
    usage_rows += extra_usage or []
    _write(out_dir / "usage_daily.csv",
           ["customer_id", "date", "data_mb", "data_gb", "voice_minutes", "sms_count", "roaming_data_mb"], usage_rows)

    _write(out_dir / "plans.csv",
           ["plan_id", "provider", "name_en", "name_ar", "monthly_price_sar", "data_allowance_gb", "voice_minutes",
            "benefits_en", "benefits_ar", "is_internal", "valid_from", "valid_to"],
           [[pid, "self", *plan_name(pid), _fmt(price), _fmt(gb), _fmt(voice), ben_en, ben_ar, "true", "2026-01-01", ""]
            for pid, gb, price, voice, ben_en, ben_ar in PLANS])

    billing_rows, addon_rows = [], []
    for c in people:
        if c.scenario == "insufficient":
            continue
        price = PLAN_BY_ID[c.plan_id][2]
        for start, end in closed_cycles(c.cycle_start_day, as_of):
            charge = sum(p for when, _, p in c.addons if start <= when <= end)
            billing_rows.append([c.customer_id, start.isoformat(), end.isoformat(), _fmt(price), _fmt(charge)])
        for when, gb, p in c.addons:
            addon_rows.append([c.customer_id, f"{int(gb)}GB", _fmt(gb), _fmt(p), when.isoformat()])
    _write(out_dir / "billing.csv", ["customer_id", "cycle_start", "cycle_end", "plan_charge_sar", "addon_charge_sar"],
           billing_rows)
    _write(out_dir / "addons.csv", ["customer_id", "name", "data_gb", "price_sar", "purchased_at"], addon_rows)

    fb_rows, n = [], 0
    for c in people:
        for type_, text, when in c.feedback:
            n += 1
            fb_rows.append([f"FDB-{n:06d}", c.customer_id, type_, text, when])
    _write(out_dir / "feedback.csv", ["feedback_id", "customer_id", "type", "text", "received_at"], fb_rows)

    _write(out_dir / "competitor_offers.csv",
           ["offer_id", "provider", "plan_name", "monthly_price_sar", "data_allowance_gb", "benefits", "eligibility",
            "valid_until", "source_url", "last_verified_at", "is_synthetic"],
           [[oid, prov, name, _fmt(price), _fmt(gb), ben, elig, until, offer_url(oid), VERIFIED_AT, "true"]
            for oid, prov, name, price, gb, ben, elig, until in COMPETITOR_OFFERS])
    return out_dir


def generate_dataset(out_dir: Path, customers: int = 500, seed: int = 42, as_of: date = AS_OF) -> Path:
    """Seed dataset: golden customers + random ones following SCENARIO_SHARES. Writes 8 CSVs."""
    return _write_all(Path(out_dir), build_customers(customers, seed, as_of), as_of)


LIVE_COUNT = 25
LIVE_ARABIC_REGION_ID = "CUS-900003"


def build_live_customers(seed: int = 7, as_of: date = AS_OF) -> list[SyntheticCustomer]:
    rng = random.Random(seed)
    people = [
        _random_customer("CUS-900001", "depletion", rng, as_of, plan_id="PLN-050", factor=1.3,
                         region=(RegionId.riyadh, "Riyadh", "Riyadh")),
        _random_customer("CUS-900002", "downgrade", rng, as_of, plan_id="PLN-200", factor=0.2,
                         region=(RegionId.makkah, "Makkah", "Jeddah")),
    ]
    scenarios = _scenario_list(LIVE_COUNT - 2, rng)
    for i, s in enumerate(scenarios, start=3):
        cid = f"CUS-{900000 + i:06d}"
        if cid == LIVE_ARABIC_REGION_ID:
            region = (RegionId.eastern, REGIONS[RegionId.eastern].ar, "Dammam")
            people.append(_random_customer(cid, s, rng, as_of, region=region))
        else:
            people.append(_random_customer(cid, s, rng, as_of, english_regions=True))
    return people


def generate_live_pack(out_dir: Path, seed: int = 7, as_of: date = AS_OF) -> Path:
    """25-customer 'fictitious operator' file imported live. Exactly 2 intentionally bad usage rows."""
    bad_rows = [
        ["CUS-900004", (as_of - timedelta(days=HISTORY_DAYS + 5)).isoformat(), -512, "", 10, 0, 0],  # negative data_mb
        ["CUS-999999", (as_of - timedelta(days=1)).isoformat(), 2048, "", 10, 0, 0],  # unknown customer_id
    ]
    return _write_all(Path(out_dir), build_live_customers(seed, as_of), as_of, extra_usage=bad_rows)


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description="Generate synthetic TelSense import files (all data fictitious).")
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--customers", type=int, default=500)
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--live-pack", action="store_true", help="25-customer live demo pack with 2 bad rows")
    args = p.parse_args(argv)
    if args.live_pack:
        out = generate_live_pack(args.out, seed=7 if args.seed is None else args.seed)
    else:
        out = generate_dataset(args.out, customers=args.customers, seed=42 if args.seed is None else args.seed)
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
