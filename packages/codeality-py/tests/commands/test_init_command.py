"""The init command's JSON plan."""

import json
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.commands.init_command import init_command
from codeality_py.report.exit_code import ExitCode


def test_json_plans_one_file_per_line_and_writes_nothing(tmp_path: Path) -> None:
    """Paths are relative to the project, the repository's workflow included."""
    (tmp_path / ".git").mkdir()
    project = tmp_path / "tools" / "x"
    project.mkdir(parents=True)
    (project / "pyproject.toml").write_text('[project]\nname = "x"\nversion = "0"\n')
    (project / "mypy.ini").write_text("[mypy]\n")

    result = CliRunner().invoke(
        init_command, ["--project", str(project), "--check", "--json", "--ci"]
    )

    assert result.exit_code == ExitCode.CONFIGURATION
    plan = {entry["path"]: entry for entry in map(json.loads, result.stdout.splitlines())}
    assert plan["mypy.ini"]["disposition"] == "conflict"
    assert plan["codeality-py.toml"]["disposition"] == "create"
    assert "[tool.deptry]" in plan["pyproject.toml"]["content"]
    assert any(path.startswith("../../.github/workflows/") for path in plan)
    assert sorted(path.name for path in project.iterdir()) == ["mypy.ini", "pyproject.toml"]


@pytest.mark.parametrize("write", ["--apply", "--force"])
def test_check_never_writes(tmp_path: Path, write: str) -> None:
    result = CliRunner().invoke(init_command, ["--project", str(tmp_path), "--check", write])
    assert result.exit_code == 2
    assert "cannot be combined" in result.output
    assert list(tmp_path.iterdir()) == []
