"""Decide whether a project needs a standalone ruff.toml."""

from pathlib import Path

from codeality_py.init.has_ruff_table import has_ruff_table
from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.missing_ruff_codes import missing_ruff_codes
from codeality_py.init.plan_asset_file import plan_asset_file
from codeality_py.init.plan_configured_elsewhere import plan_configured_elsewhere
from codeality_py.init.read_toml import read_toml


def plan_ruff(project_root: Path) -> ManagedFile | None:
    """Return a ruff.toml plan only when the project configures no ruff at all.

    Ruff resolves one configuration file per directory, and a sibling
    ruff.toml takes precedence over [tool.ruff] without merging it. Writing
    one into a project that already has a ruff table would silently discard
    its selects, ignores, excludes and per-file ignores; that project gets a
    merge instead, planned by plan_pyproject. A .ruff.toml wins over both, so
    a ruff.toml beside it would never be read.
    """
    if has_ruff_table(project_root / "pyproject.toml"):
        return None
    if (project_root / ".ruff.toml").is_file():
        return plan_configured_elsewhere(
            project_root / "ruff.toml",
            ".ruff.toml",
            missing_ruff_codes(read_toml(project_root / ".ruff.toml")),
        )
    return plan_asset_file(project_root, "ruff.toml", "ruff.toml")
