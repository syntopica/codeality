"""Translate a glob pattern into the regular expression that matches it."""

import re
from functools import lru_cache

_TOKENS = re.compile(r"\*\*/|\*\*|\*|\?|\[[^\]]*\]|\[|[^*?\[]+")
_TRANSLATIONS = {"**/": "(?:[^/]+/)*", "**": ".*", "*": "[^/]*", "?": "[^/]"}


@lru_cache(maxsize=512)
def compile_glob(pattern: str) -> re.Pattern[str]:
    """Return the compiled matcher, or raise ValueError for a broken class.

    ``src/[`` has no closing bracket and ``src/[z-a]`` an empty range. Neither
    may be matched as if the bracket were not there.
    """
    parts = [
        _TRANSLATIONS.get(token) or (token if token.startswith("[") else re.escape(token))
        for token in _TOKENS.findall(pattern)
    ]
    try:
        return re.compile(f"^{''.join(parts)}$")
    except re.error as error:
        raise ValueError(f"{pattern!r} is not a valid glob: {error.msg}") from error
