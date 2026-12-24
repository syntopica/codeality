"""Init adds to what a project already configured and never beside it."""

import tomllib
from pathlib import Path

import pytest

from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.plan_disposition import PlanDisposition
from codeality_py.init.plan_init import plan_init


def _planned(project: Path, name: str) -> ManagedFile:
    return next(item for item in plan_init(project, "lib", False) if item.path.name == name)


def _pyproject(project: Path, body: str) -> ManagedFile:
    (project / "pyproject.toml").write_text(body, encoding="utf-8")
    return _planned(project, "pyproject.toml")


@pytest.mark.parametrize(
    ("name", "body"),
    [
        (".mypy.ini", "[mypy]\nstrict = True\n"),
        ("pyproject.toml", "[tool.mypy]\nstrict = true\n"),
        ("setup.cfg", "[mypy]\nstrict = True\n"),
    ],
)
def test_mypy_configured_elsewhere_gets_no_mypy_ini(tmp_path: Path, name: str, body: str) -> None:
    (tmp_path / name).write_text(body, encoding="utf-8")
    planned = _planned(tmp_path, "mypy.ini")
    assert planned.disposition is PlanDisposition.CONFLICT
    assert planned.content is None
    assert name in planned.detail
    assert "warn_unreachable" in planned.detail
    assert "strict" not in planned.detail


def test_a_hidden_ruff_toml_gets_no_second_file(tmp_path: Path) -> None:
    (tmp_path / ".ruff.toml").write_text('[lint]\nselect = ["E"]\n', encoding="utf-8")
    planned = _planned(tmp_path, "ruff.toml")
    assert planned.disposition is PlanDisposition.CONFLICT
    assert planned.content is None
    assert "select W" in planned.detail
    assert "select E," not in planned.detail


def test_a_hidden_ruff_toml_shadowing_a_table_is_reported(tmp_path: Path) -> None:
    (tmp_path / ".ruff.toml").write_text("", encoding="utf-8")
    (tmp_path / "pyproject.toml").write_text("[tool.ruff]\n", encoding="utf-8")
    assert "shadows" in _planned(tmp_path, ".ruff.toml").detail


@pytest.mark.parametrize(
    ("name", "body"),
    [
        ("pytest.ini", "[pytest]\ntestpaths = tests\n"),
        ("tox.ini", "[pytest]\ntestpaths = tests\n"),
        ("setup.cfg", "[tool:pytest]\ntestpaths = tests\n"),
    ],
)
def test_pytest_configured_elsewhere_gets_no_table(tmp_path: Path, name: str, body: str) -> None:
    (tmp_path / name).write_text(body, encoding="utf-8")
    merged = _pyproject(tmp_path, '[project]\nname = "p"\n').content
    assert merged is not None
    assert "pytest" not in tomllib.loads(merged)["tool"]


@pytest.mark.parametrize(
    ("declared", "addopts"),
    [
        ('[dependency-groups]\nquality = ["ruff"]\n', "-ra"),
        ('[dependency-groups]\nquality = ["pytest_xdist>=3"]\n', "-ra -n auto"),
        ('[tool.poetry.group.dev.dependencies]\npytest-xdist = "^3"\n', "-ra -n auto"),
    ],
)
def test_workers_are_used_only_with_the_plugin(tmp_path: Path, declared: str, addopts: str) -> None:
    """Without pytest-xdist, -n stops pytest before the first test."""
    (tmp_path / "test").mkdir()
    merged = _pyproject(
        tmp_path, f'[project]\nname = "p"\nrequires-python = ">=3.10"\n{declared}'
    ).content
    assert merged is not None
    tool = tomllib.loads(merged)["tool"]
    assert tool["pytest"]["ini_options"] == {"addopts": addopts, "testpaths": ["test"]}
    assert ("DEP002" in tool["deptry"]["per_rule_ignores"]) is ("-n" in addopts)
    assert ("never imported" in merged) is ("-n" in addopts)


def test_the_plan_names_what_it_really_changes(tmp_path: Path) -> None:
    planned = _pyproject(
        tmp_path,
        '[project]\nname = "p"\nrequires-python = "~=3.10"\n'
        "[tool.deptry]\n[tool.pytest.ini_options]\n",
    )
    assert planned.detail == (
        "adds [tool.coverage]; no quality group: codeality-py needs Python 3.11"
    )


def test_a_dotted_ruff_at_the_document_root_is_never_left_broken(tmp_path: Path) -> None:
    planned = _pyproject(tmp_path, 'tool.ruff.lint.select = ["E"]\n')
    if planned.content is not None:
        lint = tomllib.loads(planned.content)["tool"]["ruff"]["lint"]
        assert "**/conftest.py" in lint["per-file-ignores"]
