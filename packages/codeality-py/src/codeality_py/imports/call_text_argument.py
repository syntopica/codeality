"""The string literal a call passes for one parameter."""

import ast


def call_text_argument(node: ast.Call, position: int, keyword: str) -> str:
    """Return the literal at ``position`` or under ``keyword``, else an empty string."""
    value = (
        node.args[position]
        if len(node.args) > position
        else next((item.value for item in node.keywords if item.arg == keyword), None)
    )
    if isinstance(value, ast.Constant) and isinstance(value.value, str):
        return value.value
    return ""
