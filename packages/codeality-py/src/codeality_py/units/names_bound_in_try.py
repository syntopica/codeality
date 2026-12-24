"""The names the body of a ``try`` provides, imports included."""

import ast

from codeality_py.units.bound_name import bound_name


def names_bound_in_try(statements: list[ast.stmt]) -> frozenset[str | None]:
    """Return every name the statements declare, assign or import.

    A handler that defines one of them holds the fallback of an import or a
    lookup that may fail, and not a unit of its own.
    """
    names = {bound_name(statement) for statement in statements}
    for statement in statements:
        if isinstance(statement, ast.Import | ast.ImportFrom):
            names |= {alias.asname or alias.name.split(".")[0] for alias in statement.names}
        elif isinstance(statement, ast.Assign):
            stored = (node for target in statement.targets for node in ast.walk(target))
            names |= {node.id for node in stored if isinstance(node, ast.Name)}
    return frozenset(names)
