"""The calls a file awaits with no deadline of their own."""

import ast

from codeality_py.test_audit.called_name import called_name

_DEADLINES = {"asyncio.timeout", "asyncio.timeout_at"}


def unbounded_awaits(tree: ast.Module, names: dict[str, str]) -> frozenset[ast.Call]:
    """Return each directly awaited call outside an ``asyncio.timeout`` block.

    A coroutine passed to ``wait_for``, ``create_task`` or ``gather`` may be
    cancelled long before it ends, so it is left out.
    """
    found: set[ast.Call] = set()
    pending: list[ast.AST] = [tree]
    while pending:
        node = pending.pop()
        if isinstance(node, ast.AsyncWith) and any(
            isinstance(item.context_expr, ast.Call)
            and called_name(item.context_expr.func, names) in _DEADLINES
            for item in node.items
        ):
            continue
        if isinstance(node, ast.Await) and isinstance(node.value, ast.Call):
            found.add(node.value)
        pending.extend(ast.iter_child_nodes(node))
    return frozenset(found)
