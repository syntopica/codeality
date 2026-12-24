"""Validate a config value that must be true or false."""

from typing import Any

from codeality_py.config.config_error import ConfigError


def boolean(value: Any, where: str) -> bool:
    """Return the value; ``"false"`` is a string, and ``bool()`` calls it true."""
    if not isinstance(value, bool):
        raise ConfigError(f"{where} must be true or false, found {value!r}")
    return value
