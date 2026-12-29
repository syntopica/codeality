"""What an ignore comment covers, and what only looks like one."""

from pathlib import Path

import pytest

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.module_role import ModuleRole
from codeality_py.engine.check_source_file import check_source_file

_TWO_CLASSES = "class Unit:\n    pass\n\n\nclass Other:\n    pass\n"
_IGNORE = "# codeality-py: ignore"


@pytest.fixture
def check(tmp_path: Path):
    """Return a function giving the codes and the warnings of one module."""

    def run(body: str) -> tuple[list[str], tuple[str, ...]]:
        path = tmp_path / "unit.py"
        path.write_text(body, encoding="utf-8")
        findings, warnings = check_source_file(
            path, "src/unit.py", ModuleRole.ORDINARY, BaselineConfig(project_root=tmp_path)
        )
        return [finding.code.value for finding in findings], warnings

    return run


def test_a_marker_inside_a_string_silences_nothing(check) -> None:
    body = f"DOC = '{_IGNORE}-file[BPY001] reason: documented'\n{_TWO_CLASSES}"
    assert check(body) == (["BPY001"], ())


def test_a_marker_on_a_line_of_a_docstring_silences_nothing(check) -> None:
    body = f'"""Usage.\n\n{_IGNORE}-file[BPY001] reason: documented\n"""\n{_TWO_CLASSES}'
    assert check(body) == (["BPY001"], ())


def test_a_marker_quoted_in_a_comment_silences_nothing(check) -> None:
    body = f"# Write `{_IGNORE}-file[BPY001] reason: why` to opt out.\n{_TWO_CLASSES}"
    assert check(body) == (["BPY001"], ())


def test_a_file_wide_marker_with_a_reason_still_works(check) -> None:
    body = f"{_IGNORE}-file[BPY001] reason: one protocol\n{_TWO_CLASSES}"
    assert check(body) == ([], ())


@pytest.mark.parametrize("code", ["BPY001", "BPY003", "BPY004"])
def test_an_inline_ignore_does_not_answer_for_the_whole_file(check, code: str) -> None:
    codes, warnings = check(f"{_IGNORE}[{code}]\n{_TWO_CLASSES}")
    assert codes == ["BPY001"]
    assert len(warnings) == 1
    assert "line 1" in warnings[0]
    assert f"ignore-file[{code}] reason:" in warnings[0]


def test_a_marker_chained_after_another_directive_works(check) -> None:
    query = 'QUERY = "SELECT id FROM users"  # noqa: S608'
    unit = "class Unit:\n    pass\n"
    assert check(f"{query}  {_IGNORE}[BPY006]\n{unit}") == ([], ())
    assert check(f"{query} {_IGNORE}[BPY006]\n{unit}") == ([], ())


def test_two_markers_on_one_line_both_count(check) -> None:
    declaration = 'def query(sql="SELECT id FROM users"): ...'
    assert check(f"{declaration}  {_IGNORE}[BPY006]  {_IGNORE}[BPY002]\n") == ([], ())


_QUERY = 'def unit(c):\n    c.execute(\n        """\n        SELECT id FROM users\n        """'


def test_the_closing_line_of_a_multi_line_query_takes_the_comment(check) -> None:
    assert check(f"{_QUERY},  {_IGNORE}[BPY006]\n    )\n") == ([], ())


def test_the_line_after_a_multi_line_query_does_not(check) -> None:
    codes, warnings = check(f"{_QUERY}\n    )  {_IGNORE}[BPY006]\n")
    assert codes == ["BPY006"]
    assert warnings == ("unused suppression for BPY006",)


def test_the_last_line_of_a_class_does_not_answer_for_its_name(check) -> None:
    codes, _ = check(f"class Misnamed:\n    pass  {_IGNORE}[BPY002]\n")
    assert codes == ["BPY002"]


@pytest.mark.parametrize(
    "marker",
    [
        "[BPY006,BPY001]",
        "[bpy006]",
        " [BPY006]",
        " BPY006",
        "-file[BPY001, BPY002] reason: x",
        "-next-line[BPY006]",
        "",
    ],
)
def test_a_marker_that_cannot_be_read_is_a_warning(check, marker: str) -> None:
    codes, warnings = check(f"class Unit:\n    pass\n\n\n{_IGNORE}{marker}\n")
    assert codes == []
    assert len(warnings) == 1
    assert "line 5: ignore comment not understood" in warnings[0]


@pytest.mark.parametrize(
    "comment",
    [
        f"{_IGNORE}d files are listed in codeality-py.toml",
        f"# Write `{_IGNORE}[...]` on the line.",
        "# codeality-py: see the README",
    ],
)
def test_prose_about_the_marker_is_no_warning(check, comment: str) -> None:
    assert check(f"{comment}\nclass Unit:\n    pass\n") == ([], ())


def test_a_marker_below_a_form_feed_covers_its_line(check) -> None:
    query = 'QUERY = "SELECT id FROM users"'
    assert check(f"A = 1\n\f\n{query}  {_IGNORE}[BPY006]\nclass Unit:\n    pass\n") == ([], ())


@pytest.mark.parametrize(
    "tail",
    [f"  #{_IGNORE}[BPY006]", f"  ##{_IGNORE}[BPY006]", f"  # noqa: S608 #{_IGNORE}[BPY006]"],
)
def test_a_marker_opened_by_repeated_hashes_works(check, tail: str) -> None:
    query = 'QUERY = "SELECT id FROM users"'
    body = f"{query}{tail}\nclass Unit:\n    pass\n"
    assert check(body) == ([], ())
