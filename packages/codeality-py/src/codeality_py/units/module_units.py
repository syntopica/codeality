"""The units an ordinary module is judged by."""

import ast

from codeality_py.units.count_primary_declarations import count_primary_declarations
from codeality_py.units.declaration import Declaration


def module_units(tree: ast.Module, relative_path: str) -> tuple[Declaration, ...]:
    """Return the declarations that count, or the import fallbacks without any.

    Beside a unit, ``except ImportError: def loads(s)`` is a detail of how the
    module gets its import. A module that holds nothing else exists to provide
    ``loads``, so there the fallback is its unit.
    """
    declared = count_primary_declarations(tree, relative_path)
    return declared or count_primary_declarations(tree, relative_path, fallbacks=True)
