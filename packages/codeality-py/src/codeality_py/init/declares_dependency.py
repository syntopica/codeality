"""Whether a pyproject.toml declares a package anywhere."""

import re
from typing import Any

_NAME = re.compile(r"[A-Za-z0-9._-]+")


def declares_dependency(document: dict[str, Any], package: str) -> bool:
    """Return whether any dependency list, extra or group names ``package``.

    Covers the standard tables, uv's dev-dependencies and Poetry's tables.
    """
    project = document.get("project", {})
    tool = document.get("tool", {})
    poetry = tool.get("poetry", {})
    groups = [
        project.get("dependencies", ()),
        *project.get("optional-dependencies", {}).values(),
        *document.get("dependency-groups", {}).values(),
        tool.get("uv", {}).get("dev-dependencies", ()),
        poetry.get("dependencies", ()),
        poetry.get("dev-dependencies", ()),
        *(group.get("dependencies", ()) for group in poetry.get("group", {}).values()),
    ]
    names = (_NAME.match(item) for group in groups for item in group if isinstance(item, str))
    return any(name and re.sub(r"[-_.]+", "-", name[0]).lower() == package for name in names)
