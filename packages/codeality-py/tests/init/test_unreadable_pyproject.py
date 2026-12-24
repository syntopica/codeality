"""A pyproject.toml init cannot parse is a conflict, and nothing is written around it."""

from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli


@pytest.mark.parametrize(
    ("body", "message"),
    [
        (b"[tool.ruff]\nline-length = 88\n[project\n", "line 3"),
        (b'\xef\xbb\xbf[project]\nname = "demo"\n', "byte order mark"),
        (b'[project]\nname = "caf\xe9"\n', "utf-8"),
    ],
)
def test_it_is_reported_as_a_conflict(tmp_path: Path, body: bytes, message: str) -> None:
    pyproject = tmp_path / "pyproject.toml"
    pyproject.write_bytes(body)
    result = CliRunner().invoke(cli, ["init", "--project", str(tmp_path), "--check"])
    assert result.exit_code == 2
    assert result.output.startswith(" conflict  pyproject.toml  (cannot be read")
    assert message in result.output
    CliRunner().invoke(cli, ["init", "--project", str(tmp_path), "--force"])
    assert [path.name for path in tmp_path.iterdir()] == ["pyproject.toml"]
    assert pyproject.read_bytes() == body
