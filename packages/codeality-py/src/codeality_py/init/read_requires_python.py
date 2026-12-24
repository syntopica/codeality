"""Read ``project.requires-python`` from a project's pyproject.toml."""

from pathlib import Path

from codeality_py.init.read_toml import read_toml


def read_requires_python(project_root: Path) -> str:
    """Return the declared requires-python, or an empty string without one."""
    document = read_toml(project_root / "pyproject.toml")
    return str(document.get("project", {}).get("requires-python", ""))
