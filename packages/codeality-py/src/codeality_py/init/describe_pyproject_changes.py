"""Say what a merge changes in pyproject.toml."""

from typing import Any


def describe_pyproject_changes(before: dict[str, Any], after: dict[str, Any]) -> str:
    """Return the changes between the two parsed documents, for the plan."""
    old, new = before.get("tool", {}), after.get("tool", {})
    details = []
    if "ruff" in old and old["ruff"] != new["ruff"]:
        details.append("extends the existing [tool.ruff]")
    added = [f"[tool.{name}]" for name in new if name not in old and name != "uv"]
    if "quality" in after.get("dependency-groups", {}) and "quality" not in before.get(
        "dependency-groups", {}
    ):
        added.append("the quality group")
    if old.get("uv") != new.get("uv"):
        added.append("uv default-groups")
    if added:
        details.append(f"adds {', '.join(added)}")
    return "; ".join(details)
