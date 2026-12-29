"""Read the layout a pyproject.toml already declares."""

import tomllib
from pathlib import Path

from codeality_py.pytest_config.option_words import option_words
from codeality_py.pytest_config.pytest_table import pytest_table


def pyproject_layout_hints(
    project_root: Path,
) -> tuple[tuple[str, ...], tuple[str, ...]]:
    """Return the (source-roots, test-roots) the project itself declares.

    pytest's ``pythonpath`` and ``testpaths`` are the project telling its
    tools where the code lives, and hatch's wheel ``packages`` is the same
    statement to the build backend. Both count: a ``pythonpath`` of helpers
    does not take back what the wheel ships. Firmware hosts keep their Python
    under ``host/src`` while ``pyproject.toml`` sits at the repository root,
    where directory scanning sees nothing.
    """
    pyproject = project_root / "pyproject.toml"
    if not pyproject.is_file():
        return ((), ())
    try:
        document = tomllib.loads(pyproject.read_text(encoding="utf-8"))
    except (tomllib.TOMLDecodeError, OSError, UnicodeDecodeError):
        return ((), ())
    tool = document.get("tool", {})
    pytest_options = pytest_table(document) or {}
    wheel = tool.get("hatch", {}).get("build", {}).get("targets", {}).get("wheel", {})
    packages = tuple(
        # A package at the project root has no folder of its own to scan but itself.
        item if len(Path(item).parts) == 1 else str(Path(item).parent)
        for item in wheel.get("packages", ())
        if isinstance(item, str)
    )
    pythonpath, testpaths = (
        option_words(pytest_options.get(name), f"pyproject.toml: {name}")
        for name in ("pythonpath", "testpaths")
    )
    return ((*pythonpath, *packages), testpaths)
