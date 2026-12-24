"""Read pytest's options from one of the TOML files it knows."""

import tomllib
from pathlib import Path
from typing import Any

from codeality_py.pytest_config.pytest_table import pytest_table


def read_toml_table(path: Path) -> dict[str, Any] | None:
    """Return the options, or None when the file is absent or holds none.

    ``pyproject.toml`` keeps them under ``[tool.pytest]``; pytest 9's own
    ``pytest.toml`` and ``.pytest.toml`` keep them under ``[pytest]``.
    """
    if not path.is_file():
        return None
    try:
        document = tomllib.loads(path.read_text(encoding="utf-8"))
    except (tomllib.TOMLDecodeError, OSError, UnicodeDecodeError):
        return None
    if path.name == "pyproject.toml":
        return pytest_table(document)
    table = document.get("pytest")
    return table if isinstance(table, dict) else None
