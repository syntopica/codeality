"""Whether one ``norecursedirs`` pattern names a directory."""

from fnmatch import fnmatchcase
from pathlib import Path


def matches_norecursedir(directory: Path, pattern: str) -> bool:
    """Match as pytest's ``fnmatch_ex`` does.

    A pattern with a slash is matched against the whole path, below any folder
    when it is relative; one without a slash against the folder name.
    """
    if "/" not in pattern:
        return fnmatchcase(directory.name, pattern)
    anchored = pattern if pattern.startswith("/") else f"*/{pattern}"
    return fnmatchcase(directory.as_posix(), anchored)
