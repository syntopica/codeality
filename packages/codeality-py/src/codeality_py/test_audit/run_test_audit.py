"""Run every audit check against one project."""

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.imports.collected_tests import collected_tests
from codeality_py.pytest_config.read_pytest_config import read_pytest_config
from codeality_py.test_audit.audit_report import AuditReport
from codeality_py.test_audit.conftest_files import conftest_files
from codeality_py.test_audit.coverage_in_addopts import coverage_in_addopts
from codeality_py.test_audit.hook_runs_full_gate import hook_runs_full_gate
from codeality_py.test_audit.missing_testpaths import missing_testpaths
from codeality_py.test_audit.real_sleep_in_tests import real_sleep_in_tests
from codeality_py.test_audit.xdist_candidate import xdist_candidate


def run_test_audit(config: BaselineConfig) -> AuditReport:
    """Return the findings and observations for the project."""
    root = config.project_root.resolve()
    settings = read_pytest_config(root)
    tests = collected_tests(config, settings)
    return AuditReport(
        findings=(
            *coverage_in_addopts(settings),
            *missing_testpaths(root, settings),
            *real_sleep_in_tests((*tests, *conftest_files(tests, root)), root),
        ),
        observations=(*xdist_candidate(tests, settings), *hook_runs_full_gate(root)),
    )
