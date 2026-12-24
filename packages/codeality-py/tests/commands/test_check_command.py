"""check is read-only and maps every failure to its own exit code."""

import json
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli


def _project(tmp_path: Path, body: str, name: str = "parser.py") -> Path:
    source = tmp_path / "src" / "pkg"
    source.mkdir(parents=True)
    (source / "__init__.py").write_text('"""Package."""\n', encoding="utf-8")
    (source / name).write_text(body, encoding="utf-8")
    return tmp_path


def _run(project: Path, *extra: str):
    return CliRunner().invoke(cli, ["check", "--project", str(project), *extra])


def test_check_exits_0_on_a_clean_tree(tmp_path: Path) -> None:
    project = _project(tmp_path, "class Parser:\n    pass\n")
    result = _run(project)
    assert result.exit_code == 0, result.output


def test_check_exits_1_on_a_violation(tmp_path: Path) -> None:
    project = _project(tmp_path, "class A:\n    pass\n\n\nclass B:\n    pass\n")
    result = _run(project)
    assert result.exit_code == 1
    assert "BPY001" in result.output


def test_check_exits_2_on_a_bad_config(tmp_path: Path) -> None:
    project = _project(tmp_path, "class Parser:\n    pass\n")
    (project / "codeality-py.toml").write_text("schema-version = 99\n", encoding="utf-8")
    result = _run(project)
    assert result.exit_code == 2
    assert "configuration error" in result.output


def test_json_output_is_valid_json(tmp_path: Path) -> None:
    project = _project(tmp_path, "class A:\n    pass\n\n\nclass B:\n    pass\n")
    result = _run(project, "--format", "json")
    document = json.loads(result.output)
    assert document["schema_version"] == 1
    assert document["findings"][0]["code"] == "BPY001"
    assert document["summary"]["total"] == 1


def test_check_never_writes_anything(tmp_path: Path) -> None:
    project = _project(tmp_path, "class A:\n    pass\n\n\nclass B:\n    pass\n")
    before = sorted(path.name for path in project.rglob("*"))
    _run(project)
    assert sorted(path.name for path in project.rglob("*")) == before


def test_a_syntax_error_is_reported_as_bpy000(tmp_path: Path) -> None:
    project = _project(tmp_path, "def broken(\n")
    result = _run(project)
    assert result.exit_code == 1
    assert "BPY000" in result.output


def test_an_inline_suppression_is_honoured(tmp_path: Path) -> None:
    body = 'QUERY = "SELECT id FROM users"  # codeality-py: ignore[BPY006]\n\n\nclass Parser:\n    pass\n'
    project = _project(tmp_path, body)
    result = _run(project)
    assert "BPY006" not in result.output


def test_bpy000_can_never_be_suppressed(tmp_path: Path) -> None:
    marker = "# codeality-py: " + "ignore[BPY000]"
    project = _project(tmp_path, f"def broken(  {marker}\n")
    assert _run(project).exit_code == 1


def test_roots_without_a_python_file_exit_2(tmp_path: Path) -> None:
    """A check of nothing must not pass."""
    (tmp_path / "src").mkdir()
    result = _run(tmp_path)
    assert result.exit_code == 2
    assert "no Python file under src" in result.output


def test_json_marks_recorded_debt_as_known(tmp_path: Path) -> None:
    project = _project(tmp_path, "class A:\n    pass\n\n\nclass B:\n    pass\n")
    CliRunner().invoke(cli, ["baseline", "update", "--project", str(project)])
    (project / "src/pkg/utils.py").write_text("def utils():\n    pass\n", encoding="utf-8")
    findings = json.loads(_run(project, "--format", "json").stdout)["findings"]
    states = {finding["path"]: finding["baseline_state"] for finding in findings}
    assert states == {"src/pkg/parser.py": "known", "src/pkg/utils.py": "new"}


def test_a_byte_order_mark_is_not_a_parse_error(tmp_path: Path) -> None:
    project = _project(tmp_path, "\ufeffclass Parser:\n    pass\n")
    assert _run(project).exit_code == 0


@pytest.mark.parametrize(
    ("folder", "config"),
    [("test", ""), ("spec", 'schema-version = 1\ntest-roots = ["spec"]\n')],
)
def test_a_factories_module_under_the_test_root_is_clean(
    tmp_path: Path, folder: str, config: str
) -> None:
    project = _project(tmp_path, "class Parser:\n    pass\n")
    (project / folder).mkdir()
    two = "def user():\n    pass\n\n\ndef order():\n    pass\n"
    (project / folder / "factories.py").write_text(two, encoding="utf-8")
    if config:
        (project / "codeality-py.toml").write_text(config, encoding="utf-8")
    assert _run(project).exit_code == 0
