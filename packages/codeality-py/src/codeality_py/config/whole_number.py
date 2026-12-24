"""Validate a config value that must be a whole number."""

from typing import Any

from codeality_py.config.config_error import ConfigError


def whole_number(value: Any, where: str, minimum: int = 0) -> int:
    """Return the number; a fraction, a string or a boolean is refused.

    ``int()`` would read 79.9 as 79 and true as 1, and enforce a limit nobody
    wrote. A boolean is an int in Python, so the exact type is compared.
    """
    if type(value) is not int or value < minimum:
        raise ConfigError(f"{where} must be a whole number of at least {minimum}, found {value!r}")
    return value
