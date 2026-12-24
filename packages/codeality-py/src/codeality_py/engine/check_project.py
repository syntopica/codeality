"""Run every applicable rule over one project."""

from codeality_py.affected.printable_name import printable_name
from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.module_role import ModuleRole
from codeality_py.engine.check_result import CheckResult
from codeality_py.engine.check_source_file import check_source_file
from codeality_py.engine.scan_scope_warnings import scan_scope_warnings
from codeality_py.model.finding import Finding
from codeality_py.roles.assign_module_role import assign_module_role
from codeality_py.traversal.collect_source_files import collect_source_files


def check_project(config: BaselineConfig) -> CheckResult:
    """Return every finding in the project, suppressions already applied."""
    findings: list[Finding] = []
    project_root = config.project_root.resolve()
    files = collect_source_files(config)
    roles = {
        path: assign_module_role(path.relative_to(project_root).as_posix(), config)
        for path in files
    }
    checked = tuple(path for path in files if roles[path] is not ModuleRole.EXCLUDED)
    warnings = list(scan_scope_warnings(config, files, checked))
    for path in checked:
        relative = printable_name(path.relative_to(project_root).as_posix())
        file_findings, file_warnings = check_source_file(path, relative, roles[path], config)
        findings.extend(file_findings)
        warnings.extend(f"{relative}: {warning}" for warning in file_warnings)
    return CheckResult(
        findings=tuple(sorted(findings)),
        scanned_roots=(*config.source_roots, *config.test_roots),
        scanned_files=len(checked),
        warnings=tuple(warnings),
    )
