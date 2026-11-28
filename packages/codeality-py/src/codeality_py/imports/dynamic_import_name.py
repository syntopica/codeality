"""The module a literal dynamic import names."""

import ast


def dynamic_import_name(node: ast.Call) -> str:
    """Return the string literal of ``importlib.import_module("m")`` or ``__import__("m")``.

    An empty string means the call is not such an import, or its argument is
    not a literal; a computed name cannot be traced and is left to the map.
    """
    function = node.func
    name = function.attr if isinstance(function, ast.Attribute) else getattr(function, "id", "")
    if name not in {"import_module", "__import__"} or not node.args:
        return ""
    first = node.args[0]
    if isinstance(first, ast.Constant) and isinstance(first.value, str):
        return first.value
    return ""
