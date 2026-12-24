"""Recognise a string that is a SQL statement, not prose about one."""

import re

from codeality_py.rules.compile_sql_patterns import compile_sql_patterns
from codeality_py.rules.sql_patterns import (
    ANY_CASE_SQL,
    CASED_SQL,
    SQL_CLAUSE,
    SQL_COLUMNS,
    SQL_COMMENT,
    SQL_LAID_OUT,
    SQL_SELECT,
)

_CASED = compile_sql_patterns(CASED_SQL, re.NOFLAG)
_ANY_CASE = compile_sql_patterns(ANY_CASE_SQL, re.IGNORECASE)
_SELECT = re.compile(SQL_SELECT)
_COLUMNS = re.compile(SQL_COLUMNS)
_CLAUSE = re.compile(SQL_CLAUSE, re.IGNORECASE)
_LAID_OUT = re.compile(SQL_LAID_OUT)
_COMMENT = re.compile(SQL_COMMENT)


def looks_like_sql(text: str) -> bool:
    """Return whether the text is a SQL statement.

    "Delete from favorites" is a label and "DELETE FROM users" a statement, so
    uppercase keywords are enough, and a statement in any other case has to
    start the text and show a second sign of SQL, such as a clause.
    """
    raw = _COMMENT.sub("\n", text)
    if _LAID_OUT.search(raw):
        return True
    normalised = " ".join(raw.split())
    if _CASED.search(normalised) or _ANY_CASE.search(normalised):
        return True
    select = _SELECT.search(normalised)
    if select is None:
        return False
    return bool(_COLUMNS.search(select[1]) or _CLAUSE.search(normalised))
