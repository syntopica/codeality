"""init keeps the line endings of the pyproject.toml it merges into."""

from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli

_BODY = (
    b'[project]\nname = "demo"\n\n[tool.ruff.lint]\nselect = [\n  "E",  # kept\n]\n'
    b"\n[tool.uv]\npackage = false\n"
)


def _init(project: Path) -> str:
    return CliRunner().invoke(cli, ["init", "--project", str(project), "--apply"]).output


@pytest.mark.parametrize("ending", [b"\n", b"\r\n"])
def test_every_line_keeps_the_ending_of_the_file(tmp_path: Path, ending: bytes) -> None:
    pyproject = tmp_path / "pyproject.toml"
    pyproject.write_bytes(_BODY.replace(b"\n", ending))
    _init(tmp_path)
    merged = pyproject.read_bytes()
    assert b"[tool.deptry]" in merged
    assert b"added by codeality-py init" in merged
    lines = merged.split(b"\n")[:-1]
    assert {line.endswith(b"\r") for line in lines} == {ending == b"\r\n"}
    assert b"\r\r" not in merged
    assert "unchanged  pyproject.toml" in _init(tmp_path)
    assert pyproject.read_bytes() == merged


def test_a_file_with_both_endings_keeps_the_lines_it_has(tmp_path: Path) -> None:
    pyproject = tmp_path / "pyproject.toml"
    mixed = b'[project]\r\nname = "demo"\nversion = "1"\r\n'
    pyproject.write_bytes(mixed)
    _init(tmp_path)
    assert pyproject.read_bytes().startswith(mixed)
