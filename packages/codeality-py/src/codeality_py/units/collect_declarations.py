"""Collect the top-level declaration candidates of a module."""

import ast

from codeality_py.units.declaration import Declaration
from codeality_py.units.declaration_for import declaration_for
from codeality_py.units.module_hooks import MODULE_HOOKS
from codeality_py.units.top_level_statements import top_level_statements


def collect_declarations(
    tree: ast.Module, relative_path: str, *, fallbacks: bool = False
) -> tuple[Declaration, ...]:
    """Return every top-level class, function and explicit type declaration.

    A module ``__getattr__`` or ``__dir__`` is part of the module, not a unit
    that could live in a file of its own.
    """
    declarations = (
        declaration_for(statement, relative_path)
        for statement in top_level_statements(tree, fallbacks=fallbacks)
    )
    return tuple(
        declaration
        for declaration in declarations
        if declaration is not None and declaration.name not in MODULE_HOOKS
    )
