"""The name one statement declares."""

import ast


def bound_name(statement: ast.stmt) -> str | None:
    """Return the name of a definition or a single-name assignment, else None."""
    if isinstance(statement, ast.ClassDef | ast.FunctionDef | ast.AsyncFunctionDef):
        return statement.name
    target: object = None
    if isinstance(statement, ast.Assign) and len(statement.targets) == 1:
        target = statement.targets[0]
    elif isinstance(statement, ast.AnnAssign):
        target = statement.target
    else:
        # ``type X = ...``, whose node class only exists from Python 3.12.
        target = getattr(statement, "name", None)
    return target.id if isinstance(target, ast.Name) else None
