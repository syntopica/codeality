"""Record a version, keeping the other tools' entries."""

import json
import os
import stat
import tempfile
from pathlib import Path


def write_version_stamp(path: Path, stamp: dict[str, str], name: str, version: str) -> None:
    """Write `name: version` into the file, sorted by key.

    Skips a stamp that is a symlink or not a regular file, so a committed link can
    never redirect the write. The file is replaced atomically.
    """
    try:
        if not stat.S_ISREG(os.lstat(path).st_mode):
            return
    except FileNotFoundError:
        pass
    merged = dict(sorted({**stamp, name: version}.items()))
    handle, temporary = tempfile.mkstemp(dir=path.parent, prefix=".baseline-versions-")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as file:
            file.write(json.dumps(merged, indent=2) + "\n")
        Path(temporary).replace(path)
    except BaseException:
        Path(temporary).unlink(missing_ok=True)
        raise
