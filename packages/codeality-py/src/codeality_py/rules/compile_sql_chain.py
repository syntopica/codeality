"""Compile one shared SQL pattern into the parts around its gaps."""

import re

from codeality_py.rules.sql_patterns import SQL_FRAGMENTS


def compile_sql_chain(pattern: str, flags: re.RegexFlag) -> tuple[re.Pattern[str], ...]:
    """Replace every <word> by its fragment and split at every <gap>.

    A fragment may use the ones below it, so the order is part of the table.
    """
    for name, fragment in SQL_FRAGMENTS:
        pattern = pattern.replace(name, fragment)
    return tuple(re.compile(part, flags | re.ASCII) for part in pattern.split("<gap>"))
