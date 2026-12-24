"""Translate one token of a glob: a wildcard, a bracket expression or text."""

import re

_WILDCARDS = {"**/": "(?:[^/]+/)*", "**": ".*", "*": "[^/]*", "?": "[^/]"}


def translate_glob_token(part: str) -> str:
    """Return the regular expression for the token.

    A glob negates a class with ``!`` where a regular expression has ``^``;
    both are read. Like ``*``, a class never matches the directory separator.
    """
    if part in _WILDCARDS:
        return _WILDCARDS[part]
    if not part.startswith("["):
        return re.escape(part)
    if not part.endswith("]"):
        raise ValueError("a [ without its ]")
    body = part[1:-1]
    negation = "^" if body[:1] in ("!", "^") else ""
    members = body[len(negation) :].replace("[", r"\[")
    return f"(?!/)[{negation}{members}]"
