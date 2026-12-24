"""Merging extends a consumer's rule arrays without rewriting them."""

import tomllib

import pytest

from codeality_py.init.merge_ruff_config import merge_ruff_config

_LEDGER = """\
[project]
name = "demo"

[tool.ruff]
line-length = 100

[tool.ruff.lint]
select = ["E", "F"]
ignore = [
  # Conflicts with the formatter; shared baseline.
  "E501", "W191",

  # Adoption ratchet, 2026-09-01. 456 findings; fix a family, delete its line.
  "D1",       # 456 undocumented public modules, classes, methods, functions
  "PTH",      # 232 os.path call sites predating pathlib
]
"""


def test_a_commented_ledger_keeps_every_comment_and_its_order() -> None:
    merged = merge_ruff_config(_LEDGER)
    ignore = merged[merged.index("ignore = [") :]
    assert "# 456 undocumented public modules" in ignore
    assert "# 232 os.path call sites predating pathlib" in ignore
    assert ignore.index('"E501"') < ignore.index('"D1"') < ignore.index('"PTH"')


def test_the_missing_codes_land_on_their_own_line() -> None:
    merged = merge_ruff_config(_LEDGER)
    line = next(line for line in merged.splitlines() if '"D107"' in line)
    assert "added by codeality-py init" in line
    assert "# 232" not in line


def test_nothing_is_added_twice() -> None:
    once = merge_ruff_config(_LEDGER)
    assert merge_ruff_config(once) == once


def test_a_single_line_array_stays_on_one_line() -> None:
    merged = merge_ruff_config(_LEDGER)
    select = next(line for line in merged.splitlines() if line.startswith("select = "))
    assert '"RUF"' in select
    assert select.count("[") == 1


@pytest.mark.parametrize(
    "text",
    [
        '[tool.ruff]\nlint.select = ["E"]\nlint.pydocstyle.convention = "numpy"\n[tool.x]\ny = 1\n',
        '[tool]\nruff.lint.select = ["E"]\nruff.lint.pydocstyle.convention = "numpy"\n',
        '[tool.ruff]\nlint = { select = ["E"], pydocstyle = { convention = "numpy" } }\n',
        '[tool.ruff]\nlint.select = ["E"]\nlint.pydocstyle.convention = "numpy"\n'
        '[tool.ruff.lint.per-file-ignores]\n"a" = ["D"]\n',
        '[tool.x]\ny = 1\n[project]\nname = "p"\n[tool.ruff]\nselect = ["E"]\n'
        '[tool.ruff.pydocstyle]\nconvention = "numpy"\n',
    ],
    ids=["dotted", "dotted-tool", "inline", "dotted-and-header", "legacy-top-level"],
)
def test_every_way_to_write_the_table_ends_up_where_ruff_reads_it(text: str) -> None:
    merged = merge_ruff_config(text)
    ruff = tomllib.loads(merged)["tool"]["ruff"]
    assert ruff["lint"]["select"][:3] == ["E", "W", "F"]
    assert ruff["lint"]["pydocstyle"] == {"convention": "numpy"}
    assert "**/conftest.py" in ruff["lint"]["per-file-ignores"]
    assert "select" not in ruff
    assert merge_ruff_config(merged) == merged


def test_a_rule_the_project_selects_by_name_is_not_ignored() -> None:
    merged = merge_ruff_config(
        '[tool.ruff.lint]\nselect = ["D107"]\nextend-select = ["E501"]\nignore = ["E731"]\n'
    )
    ignored = tomllib.loads(merged)["tool"]["ruff"]["lint"]["ignore"]
    assert "E731" in ignored
    assert not {"D107", "E501"} & set(ignored)
