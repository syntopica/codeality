"""Split one ini or TOML option value into words."""

import shlex
from typing import Any


def option_words(value: Any) -> tuple[str, ...]:
    """Return the words of an option that is a list in TOML and a string in ini.

    Shell quoting applies to both: ``addopts = "-m 'not slow'"`` is two words
    after ``-m``, not four.
    """
    if isinstance(value, list):
        return tuple(str(item) for item in value)
    if isinstance(value, str):
        return tuple(shlex.split(value))
    return ()
