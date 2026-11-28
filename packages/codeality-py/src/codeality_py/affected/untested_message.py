"""The line for changes no test reaches."""

from pathlib import Path

from codeality_py.affected.relative_posix import relative_posix


def untested_message(sources: tuple[Path, ...], root: Path) -> str:
    """Say that nothing tests these changes, so no run reads as a pass."""
    names = ", ".join(relative_posix(path, root) for path in sources)
    return f"affected: no test reaches {names}; these changes are untested"
