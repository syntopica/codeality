"""The modules a file asks pytest to load."""

import ast


def pytest_plugin_names(node: ast.Assign | ast.AnnAssign) -> tuple[str, ...]:
    """Return the string literals assigned to ``pytest_plugins``."""
    targets = node.targets if isinstance(node, ast.Assign) else [node.target]
    if node.value is None or not any(
        isinstance(target, ast.Name) and target.id == "pytest_plugins" for target in targets
    ):
        return ()
    return tuple(
        item.value
        for item in ast.walk(node.value)
        if isinstance(item, ast.Constant) and isinstance(item.value, str)
    )
