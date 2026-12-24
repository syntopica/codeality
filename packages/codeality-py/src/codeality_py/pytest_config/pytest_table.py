"""Find pytest's options in a parsed pyproject.toml."""

from typing import Any


def pytest_table(document: dict[str, Any]) -> dict[str, Any] | None:
    """Return ``[tool.pytest.ini_options]``, else pytest 9's ``[tool.pytest]``."""
    table = document.get("tool", {}).get("pytest")
    if not isinstance(table, dict):
        return None
    options = table.get("ini_options", table)
    return options if isinstance(options, dict) else None
