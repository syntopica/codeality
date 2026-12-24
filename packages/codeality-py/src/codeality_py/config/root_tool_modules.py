"""Modules at a project root that configure a tool."""

ROOT_TOOL_MODULES: frozenset[str] = frozenset(
    {"setup.py", "conftest.py", "noxfile.py", "tasks.py", "fabfile.py", "dodo.py"}
)
