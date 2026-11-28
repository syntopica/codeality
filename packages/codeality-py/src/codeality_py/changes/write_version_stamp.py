"""Record a version, keeping the other tools' entries."""

import json
from pathlib import Path


def write_version_stamp(path: Path, stamp: dict[str, str], name: str, version: str) -> None:
    """Write `name: version` into the file, sorted by key."""
    merged = dict(sorted({**stamp, name: version}.items()))
    path.write_text(json.dumps(merged, indent=2) + "\n", encoding="utf-8")
