"""Refuse a configuration value that is not a table of known keys."""

from typing import Any

from codeality_py.config.config_error import ConfigError


def reject_unknown_keys(table: Any, known: set[str], where: str) -> None:
    """Raise when the value is no table, or holds a key outside the known set.

    A typo must never fall back to a default and look enforced.
    """
    if not isinstance(table, dict):
        raise ConfigError(f"{where} must be a table, found {table!r}")
    unknown = sorted(set(table) - known)
    if unknown:
        raise ConfigError(f"unknown key in {where}: {', '.join(unknown)}")
