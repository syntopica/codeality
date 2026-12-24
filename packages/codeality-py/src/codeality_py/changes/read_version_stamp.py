"""Read the recorded versions."""

import json
from pathlib import Path


def read_version_stamp(path: Path) -> dict[str, str] | None:
    """Return the recorded versions, empty without a file, None when unreadable.

    The two are not the same: three tools share the file, so one that cannot be
    parsed, for example with git conflict markers, still holds their entries.
    """
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict) or not all(isinstance(value, str) for value in data.values()):
        return None
    return data
