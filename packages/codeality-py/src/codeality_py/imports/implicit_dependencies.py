"""The files pytest runs before a module without any import naming them."""

from pathlib import Path


def implicit_dependencies(file: Path, root: Path) -> tuple[Path, ...]:
    """Return the ``conftest.py`` and ``__init__.py`` files above ``file`` up to ``root``."""
    found: list[Path] = []
    for directory in file.parents:
        for name in ("conftest.py", "__init__.py"):
            candidate = directory / name
            if candidate != file and candidate.is_file():
                found.append(candidate)
        if directory == root:
            break
    return tuple(found)
