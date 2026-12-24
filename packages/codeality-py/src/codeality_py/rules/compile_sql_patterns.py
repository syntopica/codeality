"""Compile the shared SQL patterns."""

import re

from codeality_py.rules.sql_patterns import SQL_FRAGMENTS


def compile_sql_patterns(patterns: tuple[str, ...], flags: re.RegexFlag) -> re.Pattern[str]:
    """Join the patterns into one, every <word> replaced by its fragment.

    A fragment may use the ones below it, so the order is part of the table.
    """
    joined = "|".join(patterns)
    for name, fragment in SQL_FRAGMENTS:
        joined = joined.replace(name, fragment)
    return re.compile(joined, flags | re.ASCII)
