"""The directories a bare ``pytest`` run walks and finds nothing to collect under."""

import os
from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.pytest_config.ignored_by_options import ignored_by_options
from codeality_py.pytest_config.pytest_descends import pytest_descends
from codeality_py.pytest_config.pytest_settings import PytestSettings


def walked_directories(root: Path, settings: PytestSettings) -> dict[str, int]:
    """Return, per top-level entry, how many walked directories have no test file beneath.

    pytest with no ``testpaths`` and no argument collects from the working
    directory, descending into every directory that ``norecursedirs``, ``--ignore``
    and ``--ignore-glob`` leave in.
    A directory holding a test file, or an ancestor of one, is not waste.
    """
    walked: list[Path] = []
    useful: set[Path] = set()
    for directory, children, files in os.walk(root):
        here = Path(directory)
        children[:] = [
            child
            for child in children
            if pytest_descends(here / child, settings.norecursedirs)
            and not ignored_by_options(here / child, root, settings)
        ]
        walked.append(here)
        if any(fnmatchcase(f, p) for f in files for p in settings.python_files):
            useful.update((here, *here.parents))
    wasted: dict[str, int] = {}
    for entry in walked:
        if entry != root and entry not in useful:
            top = entry.relative_to(root).parts[0]
            wasted[top] = wasted.get(top, 0) + 1
    return wasted
