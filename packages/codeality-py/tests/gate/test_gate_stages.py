"""The stage commands say exactly what they run."""

from pathlib import Path

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.gate.gate_stages import gate_stages
from codeality_py.gate.run_stage import run_stage
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind
from codeality_py.gate.stage_status import StageStatus


def _commands(config: BaselineConfig) -> dict[str, tuple[str, ...]]:
    return {stage.name: stage.command for stage in gate_stages(config)}


def test_coverage_is_collected_not_merely_configured() -> None:
    config = BaselineConfig(
        project_root=Path("/p"), import_packages=("demo",), coverage_threshold=80
    )
    pytest_command = _commands(config)["pytest"]
    assert "--cov=demo" in pytest_command
    assert "--cov-fail-under=80" in pytest_command


def test_pip_audit_audits_the_synced_environment() -> None:
    """CI syncs from the lockfile first, so the environment is the lockfile."""
    config = BaselineConfig(project_root=Path("/p"))
    assert _commands(config)["pip-audit"] == ("pip-audit",)


def test_pyrefly_is_a_shadow_stage() -> None:
    config = BaselineConfig(project_root=Path("/p"))
    shadow = [stage for stage in gate_stages(config) if stage.kind.value == "shadow"]
    assert [stage.name for stage in shadow] == ["pyrefly"]


def test_a_recorded_baseline_is_honored_by_the_structural_stage(
    tmp_path: Path,
) -> None:
    (tmp_path / ".codeality-py-baseline.json").write_text("{}", encoding="utf-8")
    config = BaselineConfig(project_root=tmp_path)
    assert _commands(config)["codeality-py"] == ("codeality-py", "baseline", "check")


def test_without_a_baseline_the_structural_stage_runs_check(tmp_path: Path) -> None:
    config = BaselineConfig(project_root=tmp_path)
    assert _commands(config)["codeality-py"] == ("codeality-py", "check")


def test_accepted_advisories_reach_pip_audit(tmp_path: Path) -> None:
    config = BaselineConfig(project_root=tmp_path, audit_ignore_vulns=("PYSEC-2026-2280",))
    assert _commands(config)["pip-audit"] == (
        "pip-audit",
        "--ignore-vuln",
        "PYSEC-2026-2280",
    )


def test_a_missing_shadow_tool_is_a_skip_not_an_alarm(tmp_path: Path) -> None:
    stage = Stage("pyrefly", StageKind.SHADOW, ("definitely-not-installed-tool",))
    result = run_stage(stage, tmp_path)
    assert result.status is StageStatus.SKIPPED_NOT_APPLICABLE
    assert result.exit_code == 0


def test_a_missing_required_tool_still_fails_to_run(tmp_path: Path) -> None:
    stage = Stage("ruff", StageKind.REQUIRED, ("definitely-not-installed-tool",))
    result = run_stage(stage, tmp_path)
    assert result.status is StageStatus.FAILED_TO_RUN
    assert result.exit_code == 127


def test_pytest_reports_its_slowest_tests_on_every_run() -> None:
    """The measurement a slow suite is fixed from is in the output already."""
    config = BaselineConfig(project_root=Path("/p"), import_packages=("demo",))
    assert "--durations=10" in _commands(config)["pytest"]


def test_the_test_budget_reaches_the_pytest_stage_and_no_other() -> None:
    config = BaselineConfig(project_root=Path("/p"), test_budget_seconds=300)
    budgets = {stage.name: stage.budget_seconds for stage in gate_stages(config)}
    assert budgets["pytest"] == 300.0
    assert all(budget == 0.0 for name, budget in budgets.items() if name != "pytest")


def test_the_pytest_stage_carries_where_its_budget_came_from() -> None:
    config = BaselineConfig(
        project_root=Path("/p"),
        test_budget_seconds=600,
        test_budget_source="CODEALITY_PY_TEST_BUDGET_SECONDS",
    )
    sources = {stage.name: stage.budget_source for stage in gate_stages(config)}
    assert sources["pytest"] == "CODEALITY_PY_TEST_BUDGET_SECONDS"
    assert all(source == "" for name, source in sources.items() if name != "pytest")


def test_an_unbudgeted_pytest_stage_names_no_source() -> None:
    config = BaselineConfig(project_root=Path("/p"))
    assert {stage.name: stage.budget_source for stage in gate_stages(config)}["pytest"] == ""


def _pytest_command(config: BaselineConfig) -> tuple[str, ...]:
    return next(stage.command for stage in gate_stages(config) if "pytest" in stage.command)


def test_every_first_party_package_is_measured() -> None:
    config = BaselineConfig(project_root=Path("/p"), import_packages=("one", "two"))
    assert {"--cov=one", "--cov=two"} <= set(_pytest_command(config))


def test_every_source_root_is_measured_without_an_import_package() -> None:
    config = BaselineConfig(project_root=Path("/p"), source_roots=("api", "jobs"))
    assert {"--cov=api", "--cov=jobs"} <= set(_pytest_command(config))


def test_no_threshold_leaves_fail_under_to_the_project() -> None:
    """A zero on the command line would override [tool.coverage.report]."""
    command = _pytest_command(BaselineConfig(project_root=Path("/p")))
    assert not any(option.startswith("--cov-fail-under") for option in command)


def test_a_missing_test_root_is_not_handed_to_ruff(tmp_path: Path) -> None:
    """ruff reports E902 for a path that does not exist."""
    (tmp_path / "checks").mkdir()
    config = BaselineConfig(project_root=tmp_path, test_roots=("checks", "gone"))
    commands = _commands(config)
    assert commands["ruff"] == ("ruff", "check", "src", "checks")
    assert commands["ruff-format"] == ("ruff", "format", "--check", "src", "checks")


def test_the_pytest_stage_says_when_the_project_has_no_test(tmp_path: Path) -> None:
    config = BaselineConfig(project_root=tmp_path)
    hint = {stage.name: stage.failure_hint for stage in gate_stages(config)}["pytest"]
    assert hint == "the project has no test file; add one, as in tests/test_example.py"
    failing = Stage("pytest", StageKind.REQUIRED, ("false",), failure_hint=hint)
    assert run_stage(failing, tmp_path).detail.startswith(hint)
    passing = Stage("pytest", StageKind.REQUIRED, ("true",), failure_hint=hint)
    assert run_stage(passing, tmp_path).detail == ""
    (tmp_path / "pkg").mkdir()
    (tmp_path / "pkg" / "test_a.py").touch()
    assert not any(stage.failure_hint for stage in gate_stages(config))
