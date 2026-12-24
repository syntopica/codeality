"""A value of the wrong type exits 2 and names its key, and never crashes."""

from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.baseline.baseline_file import BASELINE_FILENAME
from codeality_py.cli import cli
from codeality_py.config.load_config import load_config


@pytest.fixture
def project(tmp_path: Path) -> Path:
    (tmp_path / "src").mkdir()
    (tmp_path / "src" / "parser.py").write_text("class Parser:\n    pass\n", encoding="utf-8")
    return tmp_path


def _write(project: Path, body: str) -> None:
    (project / "codeality-py.toml").write_text(f"schema-version = 1\n{body}\n", encoding="utf-8")


def _assert_refused(project: Path, named: str, *command: str) -> None:
    result = CliRunner().invoke(cli, [*command, "--project", str(project)])
    assert result.exit_code == 2, result.output
    assert isinstance(result.exception, SystemExit)
    assert "configuration error" in result.output
    assert named in result.output


@pytest.mark.parametrize(
    ("body", "named"),
    [
        ("coverage-threshold = 79.9", "coverage-threshold"),
        ("coverage-threshold = true", "coverage-threshold"),
        ('coverage-threshold = "80"', "coverage-threshold"),
        ("test-budget-seconds = -5", "test-budget-seconds"),
        ('test-budget-seconds = "fast"', "test-budget-seconds"),
        ('respect-gitignore = "false"', "respect-gitignore"),
        ("respect-gitignore = 0", "respect-gitignore"),
        ("limits = 5", "[limits]"),
        ("[limits]\nmax-file-lines = 0", "max-file-lines"),
        ("[limits]\ntest-max-file-lines = 1.5", "test-max-file-lines"),
        ('audit = "x"', "[audit]"),
        ("roles = 5", "[roles]"),
        ('roles = ["x"]', "[roles]"),
        ('[roles]\ndata = ["src/[z-a]"]', "[roles] data"),
        ('[roles]\ndata = ["src/["]', "[roles] data"),
        ("affected = 3", "[affected]"),
        ('[affected]\nwiden = ["a["]', "[affected] widen"),
        ('[[affected.map]]\nwhen = "a["\nto = []', "[[affected.map]] when"),
        ("overrides = 5", "[[overrides]]"),
        ("[overrides]\nreason = 'x'", "[[overrides]]"),
        ("[[overrides]]\ndisable = 5", "[[overrides]] disable"),
        ('[[overrides]]\npaths = ["a["]', "[[overrides]] paths"),
        ("[[overrides]]\nreason = 5", "[[overrides]] reason"),
    ],
)
def test_a_setting_of_the_wrong_type_exits_2(project: Path, body: str, named: str) -> None:
    _write(project, body)
    _assert_refused(project, named, "check")


def test_a_boolean_is_not_a_schema_version(project: Path) -> None:
    (project / "codeality-py.toml").write_text("schema-version = true\n", encoding="utf-8")
    _assert_refused(project, "schema-version", "check")


def test_zero_is_a_budget_and_a_threshold(project: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CODEALITY_PY_TEST_BUDGET_SECONDS", raising=False)
    _write(project, "test-budget-seconds = 0\ncoverage-threshold = 0")
    config = load_config(project)
    assert (config.test_budget_seconds, config.coverage_threshold) == (0, 0)


@pytest.mark.parametrize("command", [("check",), ("baseline", "check")])
@pytest.mark.parametrize(
    "body",
    [
        "[]",
        "5",
        '{"schema_version": 1, "entries": null}',
        '{"schema_version": 1, "entries": 5}',
        '{"schema_version": 1, "entries": {"a": 1}}',
        '{"schema_version": 1, "entries": [1]}',
        '{"schema_version": 1, "entries": [], "tool_version": 3}',
        '{"schema_version": true, "entries": []}',
        "<<<<<<< HEAD",
    ],
)
def test_a_malformed_baseline_exits_2(project: Path, body: str, command: tuple[str, ...]) -> None:
    (project / BASELINE_FILENAME).write_text(body, encoding="utf-8")
    _assert_refused(project, "baseline", *command)
