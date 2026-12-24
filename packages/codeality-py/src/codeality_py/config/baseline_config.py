"""The resolved configuration for one project."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path

from codeality_py.affected.affected_config import AffectedConfig
from codeality_py.config.limits import Limits
from codeality_py.config.module_role import ModuleRole
from codeality_py.config.override import Override


@dataclass(frozen=True, slots=True)
class BaselineConfig:
    """Everything the engine needs, already validated."""

    project_root: Path
    schema_version: int = 1
    source_roots: tuple[str, ...] = ("src",)
    test_roots: tuple[str, ...] = ("tests",)
    respect_gitignore: bool = True
    limits: Limits = field(default_factory=Limits)
    roles: Mapping[ModuleRole, tuple[str, ...]] = field(default_factory=dict)
    overrides: tuple[Override, ...] = ()
    sql_resource_globs: tuple[str, ...] = ("sql/**/*.sql",)
    # What the gate measures coverage of; empty means every source root.
    import_packages: tuple[str, ...] = ()
    # None leaves the project's own coverage ``fail_under`` in charge.
    coverage_threshold: int | None = None
    audit_ignore_vulns: tuple[str, ...] = ()
    # Seconds the pytest stage may take before the gate reports it. Zero
    # leaves the suite unbudgeted.
    test_budget_seconds: int = 0
    # Where that budget came from: the configuration file, or the environment
    # variable that overrides it for one machine. Reported beside the budget.
    test_budget_source: str = "codeality-py.toml"
    # Dependencies no import expresses, for the inner-loop ``affected`` run.
    affected: AffectedConfig = field(default_factory=AffectedConfig)
