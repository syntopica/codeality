"""Take the SQL comments out of a string."""

import re

# A line comment, or where a block comment opens.
_COMMENT = re.compile(r"/\*|(?:^|\n)[^\S\n]*--[^\n]*")


def strip_sql_comments(text: str) -> str:
    """Return the text with a line break where each comment was.

    A "/*" past the last "*/" never closes, so nothing is searched for it: a
    minified script holds thousands of them, in strings such as "image/*".
    """
    last_closer = text.rfind("*/")
    kept: list[str] = []
    start = position = 0
    while comment := _COMMENT.search(text, position):
        position = comment.end()
        if comment[0] == "/*":
            if position > last_closer:
                continue
            position = text.index("*/", position) + 2
        kept.append(text[start : comment.start()])
        start = position
    return "\n".join([*kept, text[start:]])
