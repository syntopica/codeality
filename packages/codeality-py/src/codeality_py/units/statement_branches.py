"""List the blocks of a compound statement at module level."""

import ast

from codeality_py.units.is_main_guard import is_main_guard


def statement_branches(statement: ast.stmt) -> tuple[list[ast.stmt], ...]:
    """Return the blocks that run in the module's own scope, in source order.

    The entry guard has none: what stands under it runs only as a script. A
    class or function body has its own scope and is not a block of the module.
    """
    if isinstance(statement, ast.If) and is_main_guard(statement):
        return ()
    if isinstance(statement, ast.If | ast.For | ast.While):
        return statement.body, statement.orelse
    if isinstance(statement, ast.Try | ast.TryStar):
        handlers = (handler.body for handler in statement.handlers)
        return statement.body, *handlers, statement.orelse, statement.finalbody
    if isinstance(statement, ast.With):
        return (statement.body,)
    if isinstance(statement, ast.Match):
        return tuple(case.body for case in statement.cases)
    return ()
