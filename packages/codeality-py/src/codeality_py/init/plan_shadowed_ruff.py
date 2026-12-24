"""Report a ruff.toml that silently overrides a project's [tool.ruff]."""

from pathlib import Path

from codeality_py.init.has_ruff_table import has_ruff_table
from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.plan_disposition import PlanDisposition


def plan_shadowed_ruff(project_root: Path) -> ManagedFile | None:
    """Return a conflict when both ruff configurations exist at once.

    Ruff reads one configuration per directory, so a ruff.toml or .ruff.toml beside a
    pyproject that also declares [tool.ruff] wins outright and the table is
    never read. Nothing warns: the project believes it lints against rules
    that never run. The pair usually appears over time - init writes the file
    when no table exists, and a table arrives later.
    """
    standalone = (project_root / ".ruff.toml", project_root / "ruff.toml")
    ruff_toml = next((path for path in standalone if path.is_file()), None)
    if ruff_toml is None or not has_ruff_table(project_root / "pyproject.toml"):
        return None
    return ManagedFile(
        ruff_toml,
        PlanDisposition.CONFLICT,
        "shadows [tool.ruff] in pyproject.toml, which ruff never reads; keep one of the two",
    )
