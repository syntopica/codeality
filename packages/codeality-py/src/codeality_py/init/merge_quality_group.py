"""Add the quality dependency group when a project has none."""

import tomlkit

_TOOL = "syntopica-codeality-py"


def merge_quality_group(document: tomlkit.TOMLDocument, asset: tomlkit.TOMLDocument) -> None:
    """Add ``[dependency-groups] quality`` in place and sync it by default.

    Config alone cannot make mypy, deptry, pytest-cov or pip-audit available,
    so the tools the gate requires are declared as real dependencies. A project
    that already declares this tool in a group of its own keeps that group.

    uv installs only the ``dev`` group by default, so the documented
    ``uv run codeality-py gate`` would not find the tool; an existing
    ``default-groups`` is the project's own choice and stays.
    """
    groups = document.setdefault("dependency-groups", tomlkit.table())
    if "quality" not in groups:
        if any(str(item).startswith(_TOOL) for group in groups.values() for item in group):
            return
        groups["quality"] = asset["dependency-groups"]["quality"]
    uv = document.setdefault("tool", tomlkit.table(is_super_table=True)).setdefault(
        "uv", tomlkit.table()
    )
    if "default-groups" not in uv:
        uv["default-groups"] = [name for name in ("dev", "quality") if name in groups]
