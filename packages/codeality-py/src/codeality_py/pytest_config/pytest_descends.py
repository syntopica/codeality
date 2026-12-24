"""Whether pytest collects from a directory it meets."""

from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.pytest_config.default_norecursedirs import DEFAULT_NORECURSEDIRS


def pytest_descends(directory: Path, norecursedirs: tuple[str, ...]) -> bool:
    """Return False for ``norecursedirs``, ``__pycache__`` and a virtual environment."""
    skipped = norecursedirs or DEFAULT_NORECURSEDIRS
    if any(fnmatchcase(directory.name, pattern) for pattern in skipped):
        return False
    return directory.name != "__pycache__" and not (directory / "pyvenv.cfg").is_file()
