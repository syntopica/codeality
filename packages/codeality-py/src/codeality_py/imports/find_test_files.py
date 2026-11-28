"""Find the test files pytest would collect."""

import os
from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.pytest_config.default_norecursedirs import DEFAULT_NORECURSEDIRS


def find_test_files(
    root: Path,
    test_roots: tuple[str, ...],
    python_files: tuple[str, ...],
    norecursedirs: tuple[str, ...],
) -> tuple[Path, ...]:
    """Return the sorted files under the test roots whose names match ``python_files``.

    Directories pytest does not recurse into are pruned, with its defaults
    unless the project sets ``norecursedirs``.
    """
    skipped = norecursedirs or DEFAULT_NORECURSEDIRS
    found: set[Path] = set()
    for name in test_roots:
        start = (root / name).resolve()
        if start.is_file():
            found.add(start)
            continue
        for directory, children, files in os.walk(start):
            children[:] = [
                child for child in children if not any(fnmatchcase(child, p) for p in skipped)
            ]
            found.update(
                Path(directory) / file
                for file in files
                if any(fnmatchcase(file, pattern) for pattern in python_files)
            )
    return tuple(sorted(found))
