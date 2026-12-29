"""BPY006 matches SQL by token shape, never by substring."""

import json
from pathlib import Path

import pytest

from codeality_py.config.module_role import ModuleRole
from codeality_py.rules.looks_like_sql import looks_like_sql
from codeality_py.rules.no_inline_sql import no_inline_sql

TABLE = Path(__file__).with_name("sql_strings.json")
STRINGS = json.loads(TABLE.read_text(encoding="utf-8"))
PACKAGES = Path(__file__).parents[3]
COPIES = (
    "cargo-baseline/tests/fixtures/sql_strings.json",
    "codeality-dart/test/rules/sql_strings.json",
    "codeality-go/internal/rule/testdata/sql_strings.json",
    "codeality-swift/Tests/CodealitySwiftCoreTests/sql_strings.json",
)


@pytest.mark.parametrize("text", STRINGS["sql"])
def test_a_statement_is_sql(text: str) -> None:
    assert looks_like_sql(text)


@pytest.mark.parametrize("text", STRINGS["prose"])
def test_prose_with_sql_words_is_not_sql(text: str) -> None:
    assert not looks_like_sql(text)


@pytest.mark.parametrize("copy", COPIES)
def test_every_tool_is_tested_with_the_same_strings(copy: str) -> None:
    path = PACKAGES / copy
    if not path.is_file():
        pytest.skip("the other tools are only here in the codeality repository")
    assert path.read_bytes() == TABLE.read_bytes()


def test_a_query_in_a_module_is_reported(make_source, config) -> None:
    body = 'QUERY = "SELECT id FROM users"\n\n\ndef run() -> str:\n    return QUERY\n'
    findings = no_inline_sql(make_source(body), config)
    assert len(findings) == 1
    assert findings[0].location.line == 1


def test_an_fstring_query_is_reported(make_source, config) -> None:
    body = 'def run(table: str) -> str:\n    return f"SELECT id FROM {table}"\n'
    assert no_inline_sql(make_source(body), config)


def test_implicitly_concatenated_parts_are_joined_before_matching(make_source, config) -> None:
    body = 'QUERY = (\n    "SELECT id "\n    "FROM users"\n)\n'
    assert no_inline_sql(make_source(body), config)


def test_a_docstring_is_never_reported(make_source, config) -> None:
    body = '"""Load users.\n\nRuns SELECT id FROM users under the hood.\n"""\n'
    assert no_inline_sql(make_source(body), config) == ()


def test_generated_and_stub_roles_are_exempt(make_source, config) -> None:
    body = 'QUERY = "SELECT id FROM users"\n'
    for role in (ModuleRole.GENERATED, ModuleRole.STUB, ModuleRole.EXCLUDED):
        assert no_inline_sql(make_source(body, "src/pkg/unit.py", role), config) == ()


def test_tests_are_not_exempt(make_source, config) -> None:
    body = 'QUERY = "SELECT id FROM users"\n'
    source = make_source(body, "tests/test_store.py", ModuleRole.TEST)
    assert no_inline_sql(source, config)


def test_a_multiline_fstring_query_is_one_finding(make_source, config) -> None:
    body = (
        "def run(table: str) -> str:\n"
        '    return f"""\n'
        "        SELECT id, name\n"
        "        FROM {table}\n"
        "        WHERE id > 0\n"
        '    """\n'
    )
    findings = no_inline_sql(make_source(body), config)
    assert [finding.location.line for finding in findings] == [2]
