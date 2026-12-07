"""PII masking (spec §19.3): phone numbers, e-mails and self-introduced names, before storage or any model."""

from __future__ import annotations

import re

_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "0123456789" * 2)
_SEP = r"[\s\-]?"
# Saudi mobiles: 05XXXXXXXX, 5XXXXXXXX, +9665…, 009665…, 9665…, with optional spaces/dashes.
_PHONE = re.compile(rf"(?<![\d+])(?:(?:\+|00)?966{_SEP}|0)?5(?:{_SEP}\d){{8}}(?!\d)")
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_WORD = r"[^\s,.،!?؟:;\[\]]+"
_NAME = re.compile(
    rf"(اسمي|my\s+name\s+is)\s+(?!\[NAME\]){_WORD}(?:\s+(?!\[NAME\])(?!و)\b{_WORD})?", re.IGNORECASE
)


def _name(match: re.Match) -> str:
    return f"{match.group(1)} [NAME]"


def mask_text(text: str) -> str:
    """Replace phones with [PHONE], e-mails with [EMAIL] and 1-2 words after "اسمي"/"my name is" with [NAME]."""
    text = text.translate(_DIGITS)
    text = _EMAIL.sub("[EMAIL]", text)
    text = _PHONE.sub("[PHONE]", text)
    return _NAME.sub(_name, text)
