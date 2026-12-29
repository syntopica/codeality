"""The calls a file awaits with no deadline of their own."""

import ast

_DEADLINES = {"timeout", "timeout_at"}


def unbounded_awaits(tree: ast.Module) -> frozenset[ast.Call]:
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
            and ast.unparse(item.context_expr.func).removeprefix("asyncio.") in _DEADLINES
            for item in node.items
        ):
            continue
        if isinstance(node, ast.Await) and isinstance(node.value, ast.Call):
            found.add(node.value)
        pending.extend(ast.iter_child_nodes(node))
    return frozenset(found)
