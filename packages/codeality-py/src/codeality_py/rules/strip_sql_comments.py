"""Take the SQL comments out of a string."""

import re

from codeality_py.rules.sql_patterns import SQL_COMMENT

_COMMENT = re.compile(SQL_COMMENT)


def strip_sql_comments(text: str) -> str:
    """Return the text with a line break where each comment was.

    A block comment is only looked for up to the line of the last "*/": past it,
    every "/*" would be scanned to the end of the text and never close.
    """
    closer = text.rfind("*/")
    end = 0
    if closer >= 0:
        line_break = text.find("\n", closer)
        end = len(text) if line_break < 0 else line_break
    head, tail = text[:end], text[end:]
    tail_comment = r"\n[^\S\n]*--[^\n]*" if head else r"(?:^|\n)[^\S\n]*--[^\n]*"
    return _COMMENT.sub("\n", head) + re.sub(tail_comment, "\n", tail)
