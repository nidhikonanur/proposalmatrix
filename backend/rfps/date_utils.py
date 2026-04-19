from __future__ import annotations

import datetime


def to_iso_date(value: str) -> str | None:
    cleaned = value.strip().replace(".", "")
    formats = (
        "%B %d, %Y",
        "%b %d, %Y",
        "%m/%d/%Y",
        "%m/%d/%y",
    )
    for fmt in formats:
        try:
            return datetime.datetime.strptime(cleaned, fmt).date().isoformat()
        except ValueError:
            continue
    return None
