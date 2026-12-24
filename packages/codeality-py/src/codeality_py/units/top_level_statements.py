"""List the statements a declaration can be found in."""

import ast

from codeality_py.units.flatten_statements import flatten_statements


def top_level_statements(tree: ast.Module, *, fallbacks: bool = False) -> list[ast.stmt]:
    """Return module-level statements, unwrapping every block but the entry guard.

    A declaration moved under a top-level ``if``, ``try``, ``with`` or loop is
    still a declaration; the scan must not be evadable by indenting it.
    """
    return flatten_statements(tree.body, fallbacks=fallbacks)
