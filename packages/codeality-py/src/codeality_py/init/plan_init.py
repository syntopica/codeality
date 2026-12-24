"""Work out everything init would do, without writing anything."""

from pathlib import Path

from codeality_py.init.managed_asset_files import CI_ASSET, CONFIG_ASSET, IMPORT_LINTER_ASSET
from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.plan_asset_file import plan_asset_file
from codeality_py.init.plan_mypy import plan_mypy
from codeality_py.init.plan_pyproject import plan_pyproject
from codeality_py.init.plan_ruff import plan_ruff
from codeality_py.init.plan_shadowed_ruff import plan_shadowed_ruff
from codeality_py.init.workflow_target import workflow_target


def plan_init(project_root: Path, profile: str, with_ci: bool) -> tuple[ManagedFile, ...]:
    """Return the plan. This function reads; it never writes."""
    planned = [plan_asset_file(project_root, *CONFIG_ASSET), plan_mypy(project_root)]
    standalone_ruff = plan_ruff(project_root)
    if standalone_ruff is not None:
        planned.append(standalone_ruff)
    shadowed_ruff = plan_shadowed_ruff(project_root)
    if shadowed_ruff is not None:
        planned.append(shadowed_ruff)
    planned.append(plan_pyproject(project_root))
    if with_ci:
        planned.append(plan_asset_file(project_root, CI_ASSET[0], workflow_target(project_root)))
    if profile == "app":
        planned.append(plan_asset_file(project_root, *IMPORT_LINTER_ASSET))
    return tuple(planned)
