"""Give every scanned file exactly one role, before any rule reads it."""

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.module_role import ModuleRole
from codeality_py.roles.is_under_test_root import is_under_test_root
from codeality_py.roles.matches_any_pattern import matches_any_pattern
from codeality_py.roles.test_file_patterns import TEST_FILE_PATTERNS

_CONFIGURED_LATE = (ModuleRole.ENTRYPOINT, ModuleRole.DATA, ModuleRole.REGISTRY)


def assign_module_role(  # noqa: PLR0911 - a decision table returns once per row
    relative_path: str, config: BaselineConfig
) -> ModuleRole:
    """Return the single role for this path.

    Precedence is fixed: excluded, generated, stub, test, namespace-init,
    barrel, then the configured entrypoint, data and registry roles, then
    ordinary. A test is a file under a test root or one named like a test.
    No role depends on file contents or size.
    """
    roles = config.roles
    if matches_any_pattern(relative_path, roles.get(ModuleRole.EXCLUDED, ())):
        return ModuleRole.EXCLUDED
    if matches_any_pattern(relative_path, roles.get(ModuleRole.GENERATED, ())):
        return ModuleRole.GENERATED
    if relative_path.endswith(".pyi"):
        return ModuleRole.STUB
    if matches_any_pattern(relative_path, TEST_FILE_PATTERNS) or is_under_test_root(
        relative_path, config
    ):
        return ModuleRole.TEST
    if matches_any_pattern(relative_path, roles.get(ModuleRole.NAMESPACE_INIT, ())):
        return ModuleRole.NAMESPACE_INIT
    if relative_path.endswith("__init__.py"):
        return ModuleRole.BARREL
    for role in _CONFIGURED_LATE:
        if matches_any_pattern(relative_path, roles.get(role, ())):
            return role
    return ModuleRole.ORDINARY
