"""Decide whether a project needs a mypy.ini."""

from configparser import RawConfigParser
from pathlib import Path

from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.plan_asset_file import plan_asset_file
from codeality_py.init.plan_configured_elsewhere import plan_configured_elsewhere
from codeality_py.init.read_asset import read_asset
from codeality_py.init.read_mypy_options import read_mypy_options


def plan_mypy(project_root: Path) -> ManagedFile:
    """Plan mypy.ini only where mypy is not configured in another file.

    A mypy.ini wins over every other file mypy reads, so writing one would
    drop the project's plugins and per-module options without a word.
    """
    target = project_root / "mypy.ini"
    elsewhere = None if target.is_file() else read_mypy_options(project_root)
    if elsewhere is None:
        return plan_asset_file(project_root, "mypy.ini", "mypy.ini")
    source, options = elsewhere
    asset = RawConfigParser()
    asset.read_string(read_asset("mypy.ini"))
    missing = tuple(option for option in asset.options("mypy") if option not in options)
    return plan_configured_elsewhere(target, source, missing)
