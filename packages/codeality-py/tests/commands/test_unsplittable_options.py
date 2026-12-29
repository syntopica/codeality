"""A pytest option with an unbalanced quote is a configuration error, not a traceback."""

import subprocess
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli
from codeality_py.config.load_config import load_config
from codeality_py.gate.gate_stages import gate_stages

_ADDOPTS = ("pytest.ini", "[pytest]\naddopts = -m don't\n", "pytest.ini: addopts")
_TESTPATHS = (
    "pyproject.toml",
    '[tool.pytest.ini_options]\ntestpaths = "te\'sts"\n',
    "pyproject.toml: testpaths",
)


@pytest.mark.parametrize(
    ("command", "setting"),
    [
        ("test-audit", _ADDOPTS),
        ("affected", _ADDOPTS),
        ("init", _ADDOPTS),
        ("check", _TESTPATHS),
        ("init", _TESTPATHS),
    ],
)
def test_the_command_exits_2_naming_the_option(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, command: str, setting: tuple[str, str, str]
) -> None:
    name, body, named = setting
    # init merges into an existing pyproject.toml only.
    (tmp_path / "pyproject.toml").write_text('[project]\nname = "blog"\n', encoding="utf-8")
    (tmp_path / name).write_text(body, encoding="utf-8")
    (tmp_path / "blog.py").write_text("def blog():\n    return 1\n", encoding="utf-8")
    for variable in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"):
        monkeypatch.delenv(variable, raising=False)
    identity = ("-c", "user.name=t", "-c", "user.email=t@example.com")
    for args in (("init", "-q"), ("add", "-A"), ("commit", "-q", "-m", "init")):
        subprocess.run(("git", *identity, *args), cwd=tmp_path, check=True, capture_output=True)

    result = CliRunner().invoke(cli, [command, "--project", str(tmp_path)])

    assert result.exit_code == 2, result.output
    assert f"configuration error: {named}" in result.output


def test_the_gate_keeps_its_stages_and_drops_the_hint(tmp_path: Path) -> None:
    (tmp_path / _ADDOPTS[0]).write_text(_ADDOPTS[1], encoding="utf-8")

    stages = {stage.name: stage for stage in gate_stages(load_config(tmp_path))}

    assert stages["pytest"].failure_hint == ""


def test_check_does_not_read_addopts(tmp_path: Path) -> None:
    (tmp_path / _ADDOPTS[0]).write_text(_ADDOPTS[1], encoding="utf-8")
    (tmp_path / "blog.py").write_text("def blog():\n    return 1\n", encoding="utf-8")

    result = CliRunner().invoke(cli, ["check", "--project", str(tmp_path)])

    assert result.exit_code == 0, result.output
