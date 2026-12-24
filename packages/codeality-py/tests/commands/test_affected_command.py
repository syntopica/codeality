"""affected runs the tests a change reaches, widens when it cannot tell, and never calls untested a pass."""

import subprocess
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli


def _git(root: Path, *args: str) -> None:
    subprocess.run(
        ("git", "-c", "user.name=t", "-c", "user.email=t@example.com", *args),
        cwd=root,
        check=True,
        capture_output=True,
    )


def _write(root: Path, name: str, body: str) -> None:
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(body, encoding="utf-8")


@pytest.fixture
def project(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    for variable in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"):
        monkeypatch.delenv(variable, raising=False)
    _git(tmp_path, "init", "-q")
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(tmp_path, "src/pkg/__init__.py", '"""Package."""\n')
    _write(tmp_path, "src/pkg/alpha.py", "VALUE = 1\n")
    _write(tmp_path, "src/pkg/beta.py", "VALUE = 2\n")
    _write(
        tmp_path,
        "tests/test_alpha.py",
        "from pkg.alpha import VALUE\n\n\ndef test_a():\n    assert VALUE == 1\n",
    )
    _write(
        tmp_path,
        "tests/test_beta.py",
        "from pkg.beta import VALUE\n\n\ndef test_b():\n    assert VALUE == 2\n",
    )
    _git(tmp_path, "add", "-A")
    _git(tmp_path, "commit", "-q", "-m", "init")
    return tmp_path


def _run(project: Path, *extra: str):
    return CliRunner().invoke(cli, ["affected", "--project", str(project), *extra])


def test_no_change_runs_nothing(project: Path) -> None:
    result = _run(project, "--plan")
    assert result.exit_code == 0
    assert "no Python file changed" in result.output


def test_a_changed_module_selects_only_its_test(project: Path) -> None:
    _write(project, "src/pkg/alpha.py", "VALUE = 1\nOTHER = 3\n")
    result = _run(project, "--plan")
    assert "pytest tests/test_alpha.py" in result.output
    assert "test_beta" not in result.output


def test_an_untracked_module_counts(project: Path) -> None:
    _write(project, "src/pkg/gamma.py", "VALUE = 3\n")
    result = _run(project, "--plan")
    assert "no test reaches src/pkg/gamma.py" in result.output


def test_a_changed_test_selects_itself(project: Path) -> None:
    _write(project, "tests/test_beta.py", "def test_b():\n    assert True\n")
    assert "pytest tests/test_beta.py" in _run(project, "--plan").output


def test_conftest_widens_to_the_whole_suite(project: Path) -> None:
    _write(project, "tests/conftest.py", "")
    result = _run(project, "--plan")
    assert "whole suite" in result.output
    assert "tests/conftest.py" in result.output


def test_a_deleted_module_widens(project: Path) -> None:
    (project / "src/pkg/beta.py").unlink()
    assert "was deleted" in _run(project, "--plan").output


def test_a_widen_glob_from_config_widens(project: Path) -> None:
    _write(project, "codeality-py.toml", 'schema-version = 1\n[affected]\nwiden = ["data/**"]\n')
    _git(project, "add", "-A")
    _git(project, "commit", "-q", "-m", "config")
    _write(project, "data/rows.csv", "a\n")
    assert "matches a widen glob" in _run(project, "--plan").output


def test_a_map_entry_selects_tests_for_a_data_file(project: Path) -> None:
    _write(
        project,
        "codeality-py.toml",
        'schema-version = 1\n[[affected.map]]\nwhen = "data/*.csv"\nto = ["src/pkg/beta.py"]\n',
    )
    _git(project, "add", "-A")
    _git(project, "commit", "-q", "-m", "config")
    _write(project, "data/rows.csv", "a\n")
    assert "pytest tests/test_beta.py" in _run(project, "--plan").output


def test_a_run_says_the_full_gate_has_not_run(project: Path) -> None:
    _write(project, "src/pkg/alpha.py", "VALUE = 1\nOTHER = 3\n")
    result = _run(
        project,
        "--",
        "-q",
        "-p",
        "no:cacheprovider",
        "--import-mode=importlib",
        "-o",
        "pythonpath=src",
    )
    assert result.exit_code == 0, result.output
    assert "the full gate has not run" in result.output


def test_a_failing_test_exits_1(project: Path) -> None:
    _write(project, "tests/test_alpha.py", "def test_a():\n    assert False\n")
    result = _run(project, "--", "-q", "-p", "no:cacheprovider")
    assert result.exit_code == 1


def test_a_hook_environment_does_not_hide_the_repository(
    project: Path, monkeypatch: pytest.MonkeyPatch, tmp_path_factory: pytest.TempPathFactory
) -> None:
    other = tmp_path_factory.mktemp("other")
    monkeypatch.setenv("GIT_DIR", str(other / ".git"))
    monkeypatch.setenv("GIT_WORK_TREE", str(other))
    _write(project, "src/pkg/alpha.py", "VALUE = 1\nOTHER = 3\n")
    assert "pytest tests/test_alpha.py" in _run(project, "--plan").output


def test_the_tests_do_not_inherit_the_index_of_the_running_commit(
    project: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("GIT_INDEX_FILE", str(project / ".git" / "next-index.lock"))
    body = "import os\n\n\ndef test_a():\n    assert 'GIT_INDEX_FILE' not in os.environ\n"
    _write(project, "tests/test_alpha.py", body)
    result = _run(project, "--", "-q", "-p", "no:cacheprovider")
    assert result.exit_code == 0, result.output


def test_a_bad_base_is_a_configuration_error(project: Path) -> None:
    assert _run(project, "--base", "no-such-ref", "--plan").exit_code == 2


def test_an_invalid_affected_table_is_a_configuration_error(project: Path) -> None:
    _write(project, "codeality-py.toml", "schema-version = 1\n[affected]\nwiden = 3\n")
    assert _run(project, "--plan").exit_code == 2


def test_a_run_that_collects_no_test_is_not_a_pass(
    project: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("PYTHONPATH", str(project / "src"))
    _write(project, "src/pkg/alpha.py", "VALUE = 3\n")
    result = _run(project, "--", "-k", "nothing_matches")
    assert "ran no test" in result.output
    assert "passed" not in result.output


def test_deleting_a_mapped_file_selects_its_tests(project: Path) -> None:
    _write(
        project,
        "codeality-py.toml",
        "schema-version = 1\n[[affected.map]]\nwhen = 'db/*.sql'\nto = ['src/pkg/beta.py']\n",
    )
    _write(project, "db/one.sql", "")
    _git(project, "add", "-A")
    _git(project, "commit", "-q", "-m", "map")
    (project / "db/one.sql").unlink()
    result = _run(project, "--plan")
    assert "tests/test_beta.py" in result.output
    assert "tests/test_alpha.py" not in result.output
