"""Every node of one syntax tree."""

import ast
from functools import lru_cache


@lru_cache(maxsize=1)
def tree_nodes(tree: ast.Module) -> tuple[ast.AST, ...]:
    """Return the nodes in the order of ``ast.walk``.

    The walk costs more than parsing the file, and several rules need it. They
    all look at one file before the next, so keeping the last tree is enough.
    """
    return tuple(ast.walk(tree))
