"""Split one ini or TOML option value into words."""

import shlex
from typing import Any

from codeality_py.config.config_error import ConfigError


def option_words(value: Any, where: str) -> tuple[str, ...]:
    """Return the words of an option that is a list in TOML and a string in ini.

    Shell quoting applies to both: ``addopts = "-m 'not slow'"`` is two words
    after ``-m``, not four. ``where`` names the file and option in the error.
    """
    if isinstance(value, list):
        return tuple(str(item) for item in value)
    if isinstance(value, str):
        try:
            return tuple(shlex.split(value))
        except ValueError as error:
            raise ConfigError(f"{where} cannot be split into words: {error}") from error
    return ()
