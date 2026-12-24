"""Translate a glob pattern into the regular expression that matches it."""

import re
from functools import lru_cache

from codeality_py.roles.translate_glob_token import translate_glob_token

# A ] right after the opening bracket is a member of the class, not its end.
_TOKENS = re.compile(r"\*\*/|\*\*|\*|\?|\[[!^]?\]?[^\]]*\]|\[|[^*?\[]+")


@lru_cache(maxsize=512)
def compile_glob(pattern: str) -> re.Pattern[str]:
    """Return the compiled matcher, or raise ValueError for a broken class.

    ``src/[`` has no closing bracket and ``src/[z-a]`` an empty range. Neither
    may be matched as if the bracket were not there.
    """
    try:
        body = "".join(translate_glob_token(part) for part in _TOKENS.findall(pattern))
        return re.compile(f"^{body}$")
    except (re.error, ValueError) as error:
        raise ValueError(f"{pattern!r} is not a valid glob: {error}") from error
