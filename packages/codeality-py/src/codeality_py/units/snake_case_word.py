"""Convert one underscore-free word of a declaration name to snake_case."""

import re

from codeality_py.units.split_at_capitals import split_at_capitals

# UUIDv4, TLSv1: the v belongs to the acronym, not to the number's own word.
_VERSIONED_ACRONYM = re.compile(r"([A-Z]{2,})v(?=\d)")
# 2D, B2B: one capital after a digit, with no word of its own behind it. The
# C of HTTP2Client starts a word and the U of Base64URL an acronym.
_DIGIT_AND_LETTER = re.compile(r"(?<=\d)[A-Z](?=\d|$|[A-Z][a-z])")


def snake_case_word(word: str) -> str:
    """Return the snake_case form of a word holding no underscore."""
    joined = _VERSIONED_ACRONYM.sub(lambda match: f"_{match.group(1).lower()}v", word)
    joined = _DIGIT_AND_LETTER.sub(lambda match: match.group().lower(), joined)
    return split_at_capitals(joined)
