"""Whether pytest collects from a directory it meets."""

from pathlib import Path

from codeality_py.pytest_config.default_norecursedirs import DEFAULT_NORECURSEDIRS
from codeality_py.pytest_config.matches_norecursedir import matches_norecursedir


def pytest_descends(directory: Path, norecursedirs: tuple[str, ...]) -> bool:
    """Return False for ``norecursedirs``, ``__pycache__`` and a virtual environment."""
    skipped = norecursedirs or DEFAULT_NORECURSEDIRS
    if any(matches_norecursedir(directory, pattern) for pattern in skipped):
        return False
    return directory.name != "__pycache__" and not (directory / "pyvenv.cfg").is_file()
