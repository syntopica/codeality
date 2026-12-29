"""Find the suppression markers in the comments of one file."""

import io
import re
import tokenize

# A marker opens a comment, also one chained after another tool's directive on
# the same line, such as a noqa. Quoted in the middle of prose it is only text.
_CHAINED = re.compile(r"(?:^|\s+)(?=#+\s*codeality-py:)")


def find_markers(text: str) -> tuple[tuple[int, str], ...]:
    """Return each marker with the line it is on.

    Only real comments are read. The same characters inside a string are data,
    and one string that quotes a marker must not silence a rule.
    """
    if "codeality-py:" not in text:
        return ()
    return tuple(
        (token.start[0], piece)
        for token in tokenize.generate_tokens(io.StringIO(text).readline)
        if token.type == tokenize.COMMENT
        for piece in _CHAINED.split(token.string)[1:]
    )
