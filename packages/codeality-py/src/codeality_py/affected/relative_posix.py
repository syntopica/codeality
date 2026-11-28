"""A path relative to a root, with forward slashes."""

import os
from pathlib import Path


def relative_posix(path: Path, root: Path) -> str:
    """Return ``path`` relative to ``root``; outside it the result starts with ``..``."""
    return Path(os.path.relpath(path, root)).as_posix()
