"""A check that read no source file must not pass, whatever the tests hold."""

import json
from pathlib import Path

from click.testing import CliRunner

from codeality_py.cli import cli

_UNIT = "def one():\n    pass\n"


def _write(root: Path, files: dict[str, str]) -> Path:
    for name, body in files.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body, encoding="utf-8")
    return root


def _check(project: Path, *extra: str):
    return CliRunner().invoke(cli, ["check", "--project", str(project), *extra])


def test_a_src_of_another_language_does_not_pass_on_the_tests_alone(tmp_path: Path) -> None:
    two_units = _UNIT + "\n\ndef two():\n    pass\n"
    files = {"src/index.js": "", "app/x.py": two_units, "tests/test_a.py": ""}
    result = _check(_write(tmp_path, files))
    assert result.exit_code == 2
    assert "no Python file under src" in result.output
    (tmp_path / "app" / "__init__.py").touch()
    result = _check(tmp_path)
    assert result.exit_code == 1
    assert "BPY001" in result.output


def test_excluding_every_source_file_exits_2(tmp_path: Path) -> None:
    files = {
        "codeality-py.toml": 'schema-version = 1\n[roles]\nexcluded = ["src/*.py"]\n',
        "src/one.py": _UNIT,
        "tests/test_a.py": "",
    }
    result = _check(_write(tmp_path, files))
    assert result.exit_code == 2
    assert "excluded leaves no file to check under src" in result.output


def test_one_empty_source_root_among_others_is_a_warning(tmp_path: Path) -> None:
    files = {
        "codeality-py.toml": 'schema-version = 1\nsource-roots = ["src", "web"]\n',
        "src/one.py": _UNIT,
        "web/index.js": "",
        "tests/test_a.py": "",
    }
    result = _check(_write(tmp_path, files))
    assert result.exit_code == 0
    assert "warning: source root web holds no Python file to check" in result.output


def test_a_missing_test_root_is_a_warning(tmp_path: Path) -> None:
    files = {
        "codeality-py.toml": 'schema-version = 1\ntest-roots = ["nope"]\n',
        "src/one.py": _UNIT,
    }
    result = _check(_write(tmp_path, files), "--format", "json")
    assert result.exit_code == 0
    assert json.loads(result.output)["warnings"] == ["test root nope does not exist"]


def test_a_project_fresh_from_init_without_tests_passes(tmp_path: Path) -> None:
    files = {"pyproject.toml": '[project]\nname = "demo"\n', "src/demo/one.py": _UNIT}
    project = _write(tmp_path, files)
    CliRunner().invoke(cli, ["init", "--project", str(project), "--apply"])
    assert 'test-roots = ["tests"]' in (project / "codeality-py.toml").read_text(encoding="utf-8")
    assert _check(project).exit_code == 0


def test_a_project_of_tests_only_is_still_checked(tmp_path: Path) -> None:
    assert _check(_write(tmp_path, {"tests/test_a.py": _UNIT})).exit_code == 0
