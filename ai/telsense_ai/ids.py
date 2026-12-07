from uuid import uuid4


def new_id(prefix: str) -> str:
    """Prefixed id per spec §16.1, e.g. ``REC-1A2B3C4D``."""
    return f"{prefix}-{uuid4().hex[:8].upper()}"
