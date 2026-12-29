"""Recognise a string that is a SQL statement, not prose about one."""

import re

from codeality_py.rules.compile_sql_chain import compile_sql_chain
from codeality_py.rules.compile_sql_patterns import compile_sql_patterns
from codeality_py.rules.search_sql_chain import search_sql_chain
from codeality_py.rules.sql_patterns import (
    ANY_CASE_SQL,
    CASED_SQL,
    SQL_CLAUSE,
    SQL_COLUMNS,
    SQL_LAID_OUT,
    SQL_SELECT,
)
from codeality_py.rules.strip_sql_comments import strip_sql_comments

_CASED = compile_sql_patterns(CASED_SQL, re.NOFLAG)
_ANY_CASE = compile_sql_patterns(ANY_CASE_SQL, re.IGNORECASE)
_SELECT = compile_sql_chain(SQL_SELECT, re.NOFLAG)
_COLUMNS = re.compile(SQL_COLUMNS)
_CLAUSE = re.compile(SQL_CLAUSE, re.IGNORECASE)
_LAID_OUT = re.compile(SQL_LAID_OUT)


def looks_like_sql(text: str) -> bool:
    """Return whether the text is a SQL statement.

    "Delete from favorites" is a label and "DELETE FROM users" a statement, so
    uppercase keywords are enough, and a statement in any other case has to
    start the text and show a second sign of SQL, such as a clause.
    """
    raw = strip_sql_comments(text)
    if _LAID_OUT.search(raw):
        return True
    normalised = " ".join(raw.split())
    if any(search_sql_chain(chain, normalised) for chain in (*_CASED, *_ANY_CASE)):
        return True
    select = search_sql_chain(_SELECT, normalised)
    if select is None:
        return False
    # The head of the select takes one character of the columns.
    columns = normalised[select[0].end() - 1 : select[1].start()]
    return bool(_COLUMNS.search(columns) or _CLAUSE.search(normalised))
