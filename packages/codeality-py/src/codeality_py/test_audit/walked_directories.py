"""The directories a bare ``pytest`` run walks and finds nothing to collect under."""

import os
from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.pytest_config.pytest_descends import pytest_descends


def walked_directories(
    root: Path, python_files: tuple[str, ...], norecursedirs: tuple[str, ...]
) -> dict[str, int]:
    """Return, per top-level entry, how many walked directories have no test file beneath.

    pytest with no ``testpaths`` and no argument collects from the working
    directory, descending into every directory ``norecursedirs`` does not name.
    A directory holding a test file, or an ancestor of one, is not waste.
    """
    walked: list[Path] = []
    useful: set[Path] = set()
    for directory, children, files in os.walk(root):
        here = Path(directory)
        children[:] = [c for c in children if pytest_descends(here / c, norecursedirs)]
        walked.append(here)
        if any(fnmatchcase(f, p) for f in files for p in python_files):
            useful.update((here, *here.parents))
    wasted: dict[str, int] = {}
    for entry in walked:
        if entry != root and entry not in useful:
            top = entry.relative_to(root).parts[0]
            wasted[top] = wasted.get(top, 0) + 1
    return wasted
