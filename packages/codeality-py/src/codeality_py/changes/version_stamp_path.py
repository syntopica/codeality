"""Where the versions already seen are recorded."""

from pathlib import Path

STAMP_FILE = ".baseline-versions.json"


def version_stamp_path(project_root: Path) -> Path:
    """The file shared with `baseline-changes` and `cargo baseline`."""
    return project_root / STAMP_FILE
