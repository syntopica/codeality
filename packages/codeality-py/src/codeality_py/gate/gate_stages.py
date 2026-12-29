"""The stages the gate runs, in order."""

from codeality_py.baseline.baseline_file import BASELINE_FILENAME
from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.config_error import ConfigError
from codeality_py.config.missing_test_roots import missing_test_roots
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind
from codeality_py.imports.collected_tests import collected_tests
from codeality_py.pytest_config.read_pytest_config import read_pytest_config


def gate_stages(config: BaselineConfig) -> tuple[Stage, ...]:
    """Return the ordered stages for this project.

    Coverage is collected rather than merely configured, for every package or
    source root; without a coverage-threshold the project's own ``fail_under``
    decides, which a zero on the command line would override. pip-audit audits the
    installed environment, which the CI workflow builds with "uv sync
    --locked", so what is audited is exactly what the lockfile pins.

    pytest reports its slowest tests every run, so a suite that goes over its
    budget hands the reader the measurement in the same output, and a suite
    creeping towards it is visible before it gets there.

    Only the stages whose exit codes tell a broken setup from a finding name
    their unusable codes. "ruff format --check" and mypy exit 2 for a source
    file with a syntax error as well, which is a finding.

    ruff reports a path that does not exist as an error, so a missing test root
    is left out here; the gate warns about it. pytest fails without a test, and
    its own output does not say how to fix that.
    """
    missing = missing_test_roots(config)
    roots = [*config.source_roots, *(root for root in config.test_roots if root not in missing)]
    example = f"{config.test_roots[0]}/test_example.py" if config.test_roots else "test_example.py"
    hint = f"the project has no test file; add one, as in {example}"
    try:
        if collected_tests(config, read_pytest_config(config.project_root)):
            hint = ""
    except ConfigError:
        # No hint: pytest reports the option it cannot split itself.
        hint = ""
    measured = config.import_packages or config.source_roots
    threshold = config.coverage_threshold
    # A recorded baseline is the migration plan; the gate must honor it, or
    # recording debt could never turn the gate green.
    structural = (
        ("codeality-py", "baseline", "check")
        if (config.project_root / BASELINE_FILENAME).is_file()
        else ("codeality-py", "check")
    )
    return (
        Stage("ruff", StageKind.REQUIRED, ("ruff", "check", *roots), unusable_codes=(2,)),
        Stage("ruff-format", StageKind.REQUIRED, ("ruff", "format", "--check", *roots)),
        Stage("mypy", StageKind.REQUIRED, ("mypy", *config.source_roots)),
        Stage("codeality-py", StageKind.REQUIRED, structural, unusable_codes=(2, 3)),
        Stage("deptry", StageKind.REQUIRED, ("deptry", ".")),
        Stage(
            "pip-audit",
            StageKind.REQUIRED,
            (
                "pip-audit",
                *(part for vuln in config.audit_ignore_vulns for part in ("--ignore-vuln", vuln)),
            ),
        ),
        Stage(
            "pytest",
            StageKind.REQUIRED,
            (
                "pytest",
                *(f"--cov={name}" for name in measured),
                "--cov-report=term-missing",
                *(() if threshold is None else (f"--cov-fail-under={threshold}",)),
                "--durations=10",
            ),
            budget_seconds=float(config.test_budget_seconds),
            budget_source=config.test_budget_source if config.test_budget_seconds else "",
            failure_hint=hint,
            # Not the exit code: pytest exits 1, not 5, when a coverage threshold
            # fails on top. A failing doctest is a test, though no file is one.
            hint_markers=("no tests ran", "file or directory not found"),
        ),
        Stage("pyrefly", StageKind.SHADOW, ("pyrefly", "check")),
    )
