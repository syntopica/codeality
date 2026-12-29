"""What a file calls ``time``, ``asyncio`` and the things it imports from them."""

import ast

_MODULES = ("time", "asyncio")


def timing_names(tree: ast.Module) -> dict[str, str]:
    """Return each local name mapped to the dotted name it stands for.

    The module names stand for themselves even without an import. A name the
    file never imports from them, such as a project function ``sleep``, is
    absent.
    """
    names = {module: module for module in _MODULES}
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.name in _MODULES:
                    names[alias.asname or alias.name] = alias.name
        elif isinstance(node, ast.ImportFrom) and node.module in _MODULES and not node.level:
            for alias in node.names:
                names[alias.asname or alias.name] = f"{node.module}.{alias.name}"
    return names
