"""Merge the tables codeality-py owns into an existing pyproject.toml."""

from pathlib import Path

import tomlkit

from codeality_py.init.merge_quality_group import merge_quality_group
from codeality_py.init.owned_tables import owned_tables
from codeality_py.init.read_asset import read_asset
from codeality_py.init.supports_quality_group import supports_quality_group


def merge_pyproject_sections(pyproject_text: str, project_root: Path) -> str:
    """Return the text with the owned tables added where they are absent.

    A table the project already declares is left exactly as it is: init adds
    what is missing and never rewrites what a project decided for itself. The
    quality group comes first, because the pytest table depends on whether the
    project ends up with pytest-xdist.
    """
    document = tomlkit.parse(pyproject_text)
    if supports_quality_group(str(document.get("project", {}).get("requires-python", ""))):
        merge_quality_group(document, tomlkit.parse(read_asset("pyproject-sections.toml")))
    tool = document.setdefault("tool", tomlkit.table(True))
    for name, table in owned_tables(document, project_root).items():
        if name not in tool:
            tool[name] = table
    return tomlkit.dumps(document)
