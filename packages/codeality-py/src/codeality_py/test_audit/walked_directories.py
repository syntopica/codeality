"""The directories a bare ``pytest`` run walks and finds nothing to collect under."""

import os
from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.pytest_config.default_norecursedirs import DEFAULT_NORECURSEDIRS


def walked_directories(
    root: Path, python_files: tuple[str, ...], norecursedirs: tuple[str, ...]
) -> dict[str, int]:
    """Return, per top-level entry, how many walked directories have no test file beneath.

    pytest with no ``testpaths`` and no argument collects from the working
    directory, descending into every directory ``norecursedirs`` does not name.
    A directory holding a test file, or an ancestor of one, is not waste.
    """
    skipped = norecursedirs or DEFAULT_NORECURSEDIRS
    walked: list[Path] = []
    useful: set[Path] = set()
    for directory, children, files in os.walk(root):
        children[:] = [c for c in children if not any(fnmatchcase(c, p) for p in skipped)]
        here = Path(directory)
        walked.append(here)
        if any(fnmatchcase(f, p) for f in files for p in python_files):
            useful.update((here, *here.parents))
    wasted: dict[str, int] = {}
    for entry in walked:
        if entry != root and entry not in useful:
            top = entry.relative_to(root).parts[0]
            wasted[top] = wasted.get(top, 0) + 1
    return wasted
