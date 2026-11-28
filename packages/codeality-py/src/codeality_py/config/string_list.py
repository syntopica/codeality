"""Validate a config value that must be a list of strings."""

from typing import Any

from codeality_py.config.config_error import ConfigError


def string_list(value: Any, where: str) -> tuple[str, ...]:
    """Return the strings; anything else is a configuration error."""
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ConfigError(f"{where} must be a list of strings")
    return tuple(value)
