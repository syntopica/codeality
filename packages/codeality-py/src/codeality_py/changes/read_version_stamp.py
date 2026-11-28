"""Read the recorded versions."""

import json
from pathlib import Path


def read_version_stamp(path: Path) -> dict[str, str] | None:
    """Return the recorded versions, or None when nothing is recorded yet."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return data if isinstance(data, dict) else None
