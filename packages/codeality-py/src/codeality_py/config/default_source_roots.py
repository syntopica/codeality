"""The source roots a project has when nothing else is declared."""

from pathlib import Path

from codeality_py.config.holds_python_file import holds_python_file
from codeality_py.config.non_source_directories import NON_SOURCE_DIRECTORIES


def default_source_roots(project_root: Path) -> tuple[str, ...]:
    """Return ``src`` when it holds Python, else the packages at the project root.

    A ``src`` of C++ or JavaScript says nothing about where the Python is, and
    mypy fails on a folder without a Python file.
    """
    if (project_root / "src").is_dir() and holds_python_file(project_root, "src"):
        return ("src",)
    return tuple(
        sorted(
            entry.name
            for entry in project_root.iterdir()
            if entry.is_dir()
            and entry.name not in NON_SOURCE_DIRECTORIES
            and (entry / "__init__.py").is_file()
        )
    )
