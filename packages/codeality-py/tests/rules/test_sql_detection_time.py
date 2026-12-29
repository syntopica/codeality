"""The shared SQL detector reads a long string in one pass per pattern."""

import time

import pytest

from codeality_py.rules.looks_like_sql import looks_like_sql

HOSTILE_UNITS = (
    "var a={b:function(c){return d.from(c).select(e)}};select x from y where;",
    "select ",
    "SELECT ",
    "UPDATE a ",
    "; select a from b join c ",
    "; insert into a ( ",
    "; select [a ",
    "; select a, ",
    "=( select ",
    "/* ",
    'b="image/* ";',
)


@pytest.mark.parametrize("unit", HOSTILE_UNITS)
def test_a_long_string_is_checked_quickly(unit: str) -> None:
    text = 'a="*/*";' + (unit * (200_000 // len(unit) + 1))[:200_000]
    started = time.perf_counter()
    looks_like_sql(text)
    # Under a second on an idle machine; the margin is for a loaded CI runner.
    assert time.perf_counter() - started < 5
