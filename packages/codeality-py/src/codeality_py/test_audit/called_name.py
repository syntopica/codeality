"""The dotted timing function a call expression refers to."""

import ast


def called_name(function: ast.expr, names: dict[str, str]) -> str:
    """Return the dotted name behind ``name`` or ``module.name``, else an empty string."""
    if isinstance(function, ast.Name):
        return names.get(function.id, "")
    if isinstance(function, ast.Attribute) and isinstance(function.value, ast.Name):
        module = names.get(function.value.id, "")
        return f"{module}.{function.attr}" if module else ""
    return ""
