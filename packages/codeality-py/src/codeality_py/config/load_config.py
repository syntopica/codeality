"""Read and validate ``codeality-py.toml`` for one project."""

import os
from pathlib import Path

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.boolean import boolean
from codeality_py.config.check_schema_version import (
    SUPPORTED_SCHEMA_VERSION,
    check_schema_version,
)
from codeality_py.config.discover_source_roots import discover_source_roots
from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.config.environment_test_budget import (
    TEST_BUDGET_ENV_VAR,
    environment_test_budget,
)
from codeality_py.config.glob_list import glob_list
from codeality_py.config.limits import Limits
from codeality_py.config.parse_affected import parse_affected
from codeality_py.config.parse_import_packages import parse_import_packages
from codeality_py.config.parse_overrides import parse_overrides
from codeality_py.config.parse_roles import parse_roles
from codeality_py.config.read_config_document import read_config_document
from codeality_py.config.reject_unknown_keys import reject_unknown_keys
from codeality_py.config.require_existing_roots import require_existing_roots
from codeality_py.config.string_list import string_list
from codeality_py.config.whole_number import whole_number

CONFIG_FILENAME = "codeality-py.toml"

_TOP_LEVEL_KEYS = {
    "schema-version",
    "source-roots",
    "test-roots",
    "respect-gitignore",
    "sql-resource-globs",
    "import-package",
    "coverage-threshold",
    "test-budget-seconds",
    "limits",
    "audit",
    "affected",
    "roles",
    "overrides",
}
_LIMIT_KEYS = {"max-file-lines", "test-max-file-lines"}
_AUDIT_KEYS = {"ignore-vulns"}


def load_config(project_root: Path) -> BaselineConfig:
    """Return the validated configuration, or defaults when no file exists."""
    document = read_config_document(project_root / CONFIG_FILENAME)
    reject_unknown_keys(document, _TOP_LEVEL_KEYS, "the document root")
    check_schema_version(document)

    limits = document.get("limits", {})
    reject_unknown_keys(limits, _LIMIT_KEYS, "[limits]")
    audit = document.get("audit", {})
    reject_unknown_keys(audit, _AUDIT_KEYS, "[audit]")
    named_roots = string_list(document.get("source-roots", []), "source-roots")
    require_existing_roots(project_root, named_roots)
    test_roots = string_list(document.get("test-roots", []), "test-roots")
    threshold = document.get("coverage-threshold")
    budget = whole_number(document.get("test-budget-seconds", 0), "test-budget-seconds")
    budget_override = environment_test_budget(os.environ)
    return BaselineConfig(
        project_root=project_root,
        schema_version=SUPPORTED_SCHEMA_VERSION,
        source_roots=named_roots or discover_source_roots(project_root),
        test_roots=test_roots or discover_test_roots(project_root),
        respect_gitignore=boolean(document.get("respect-gitignore", True), "respect-gitignore"),
        limits=Limits(
            max_file_lines=whole_number(
                limits.get("max-file-lines", 150), "[limits] max-file-lines", 1
            ),
            test_max_file_lines=whole_number(
                limits.get("test-max-file-lines", 300), "[limits] test-max-file-lines", 1
            ),
        ),
        roles=parse_roles(document.get("roles", {})),
        overrides=parse_overrides(document.get("overrides", [])),
        sql_resource_globs=glob_list(
            document.get("sql-resource-globs", ["sql/**/*.sql"]), "sql-resource-globs"
        ),
        import_packages=parse_import_packages(document.get("import-package", [])),
        coverage_threshold=(
            None if threshold is None else whole_number(threshold, "coverage-threshold")
        ),
        audit_ignore_vulns=string_list(audit.get("ignore-vulns", []), "[audit] ignore-vulns"),
        test_budget_seconds=budget if budget_override is None else budget_override,
        test_budget_source=TEST_BUDGET_ENV_VAR if budget_override is not None else CONFIG_FILENAME,
        affected=parse_affected(document.get("affected", {})),
    )
