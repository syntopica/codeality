"""List the statements of a block, those of nested blocks included."""

import ast

from codeality_py.units.bound_name import bound_name
from codeality_py.units.names_bound_in_try import names_bound_in_try
from codeality_py.units.statement_branches import statement_branches


def flatten_statements(block: list[ast.stmt], *, fallbacks: bool = False) -> list[ast.stmt]:
    """Return the statements in source order, compound ones unwrapped.

    A name that an earlier branch of the same statement declares is left out of
    the later ones: it is the same unit written twice, as a function per
    platform is. A name the body of a ``try`` imports or assigns counts as
    declared there, unless ``fallbacks`` asks for what the handlers define.
    """
    statements: list[ast.stmt] = []
    for statement in block:
        statements.append(statement)
        written: set[str | None] = set()
        for branch in statement_branches(statement):
            inner = flatten_statements(branch, fallbacks=fallbacks)
            statements.extend(
                item
                for item in inner
                if bound_name(item) is None or bound_name(item) not in written
            )
            if isinstance(statement, ast.Try | ast.TryStar):
                written |= (
                    {bound_name(item) for item in inner if not isinstance(item, ast.Assign)}
                    if fallbacks
                    else names_bound_in_try(inner)
                )
            else:
                written |= {bound_name(item) for item in inner}
    return statements
