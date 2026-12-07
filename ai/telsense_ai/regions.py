"""Saudi administrative regions (spec §16.2 RegionId) and free-text normalisation."""

from __future__ import annotations

import re

from .models import L10n, RegionId

REGIONS: dict[RegionId, L10n] = {
    RegionId.riyadh: L10n(ar="الرياض", en="Riyadh"),
    RegionId.makkah: L10n(ar="مكة المكرمة", en="Makkah"),
    RegionId.madinah: L10n(ar="المدينة المنورة", en="Madinah"),
    RegionId.eastern: L10n(ar="المنطقة الشرقية", en="Eastern Province"),
    RegionId.qassim: L10n(ar="القصيم", en="Qassim"),
    RegionId.asir: L10n(ar="عسير", en="Asir"),
    RegionId.tabuk: L10n(ar="تبوك", en="Tabuk"),
    RegionId.hail: L10n(ar="حائل", en="Hail"),
    RegionId.northern: L10n(ar="الحدود الشمالية", en="Northern Borders"),
    RegionId.jazan: L10n(ar="جازان", en="Jazan"),
    RegionId.najran: L10n(ar="نجران", en="Najran"),
    RegionId.bahah: L10n(ar="الباحة", en="Al Bahah"),
    RegionId.jawf: L10n(ar="الجوف", en="Al Jouf"),
}

_ALIASES: dict[str, RegionId] = {
    "mecca": RegionId.makkah,
    "makka": RegionId.makkah,
    "مكة": RegionId.makkah,
    "منطقة مكة المكرمة": RegionId.makkah,
    "medina": RegionId.madinah,
    "al madinah": RegionId.madinah,
    "المدينة": RegionId.madinah,
    "eastern": RegionId.eastern,
    "eastern region": RegionId.eastern,
    "ash sharqiyah": RegionId.eastern,
    "sharqiyah": RegionId.eastern,
    "الشرقية": RegionId.eastern,
    "al qassim": RegionId.qassim,
    "qasim": RegionId.qassim,
    "aseer": RegionId.asir,
    "assir": RegionId.asir,
    "haeil": RegionId.hail,
    "ha'il": RegionId.hail,
    "حايل": RegionId.hail,
    "northern borders": RegionId.northern,
    "northern border": RegionId.northern,
    "الشمالية": RegionId.northern,
    "jizan": RegionId.jazan,
    "gizan": RegionId.jazan,
    "جيزان": RegionId.jazan,
    "baha": RegionId.bahah,
    "al baha": RegionId.bahah,
    "al bahah": RegionId.bahah,
    "الباحه": RegionId.bahah,
    "jouf": RegionId.jawf,
    "al jawf": RegionId.jawf,
    "al-jouf": RegionId.jawf,
    "al-jawf": RegionId.jawf,
    "riyad": RegionId.riyadh,
    "ar riyad": RegionId.riyadh,
}


def _key(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().casefold())


_LOOKUP: dict[str, RegionId] = {}
for _rid, _name in REGIONS.items():
    for _k in (_rid.value, _name.en, _name.ar):
        _LOOKUP[_key(_k)] = _rid
for _alias, _rid in _ALIASES.items():
    _LOOKUP[_key(_alias)] = _rid


def normalize_region(text: str) -> RegionId | None:
    """Map a region id, English/Arabic name or common alias to a RegionId (case-insensitive)."""
    if not text:
        return None
    return _LOOKUP.get(_key(text))
