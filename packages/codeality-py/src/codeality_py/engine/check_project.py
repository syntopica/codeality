"""Run every applicable rule over one project."""

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.config_error import ConfigError
from codeality_py.config.module_role import ModuleRole
from codeality_py.engine.check_result import CheckResult
from codeality_py.engine.check_source_file import check_source_file
from codeality_py.model.finding import Finding
from codeality_py.roles.assign_module_role import assign_module_role
from codeality_py.traversal.collect_source_files import collect_source_files


def check_project(config: BaselineConfig) -> CheckResult:
    """Return every finding in the project, suppressions already applied.

    Roots with no Python file are a configuration error: a check of nothing
    must not pass.
    """
    findings: list[Finding] = []
    warnings: list[str] = []
    project_root = config.project_root.resolve()
    scanned = 0
    files = collect_source_files(config)
    if not files:
        roots = ", ".join((*config.source_roots, *config.test_roots))
        raise ConfigError(f"no Python file under {roots}")
    for path in files:
        relative = path.relative_to(project_root).as_posix()
        role = assign_module_role(relative, config)
        if role is ModuleRole.EXCLUDED:
            continue
        scanned += 1
        file_findings, file_warnings = check_source_file(path, relative, role, config)
        findings.extend(file_findings)
        warnings.extend(f"{relative}: {warning}" for warning in file_warnings)
    return CheckResult(
        findings=tuple(sorted(findings)),
        scanned_roots=(*config.source_roots, *config.test_roots),
        scanned_files=scanned,
        warnings=tuple(warnings),
    )
