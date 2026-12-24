"""Validate a config value that must be a list of glob patterns."""

from typing import Any

from codeality_py.config.config_error import ConfigError
from codeality_py.config.string_list import string_list
from codeality_py.roles.compile_glob import compile_glob


def glob_list(value: Any, where: str) -> tuple[str, ...]:
    """Return the patterns, each one known to compile.

    A pattern is matched long after the configuration was read, where a broken
    one could only crash the check or quietly match nothing.
    """
    patterns = string_list(value, where)
    for pattern in patterns:
        try:
            compile_glob(pattern)
        except ValueError as error:
            raise ConfigError(f"{where}: {error}") from error
    return patterns
