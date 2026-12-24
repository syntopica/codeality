"""Where a bare ``pytest`` starts to collect."""

import glob
from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings


def collection_roots(project_root: Path, settings: PytestSettings) -> tuple[str, ...]:
    """Return what ``testpaths`` matches, relative to the root, or the root itself.

    pytest expands each entry as a glob, and searches from the working
    directory when there is no ``testpaths`` or nothing matches it.
    """
    matched = (
        path
        for pattern in settings.testpaths
        # Path.glob refuses the absolute patterns pytest accepts.
        for path in sorted(glob.glob(pattern, root_dir=project_root, recursive=True))  # noqa: PTH207
    )
    return tuple(dict.fromkeys(matched)) or (".",)
