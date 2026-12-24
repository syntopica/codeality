"""Whether a folder holds tests and no product code."""

import ast
from pathlib import Path

from codeality_py.roles.matches_any_pattern import matches_any_pattern
from codeality_py.roles.test_file_patterns import TEST_FILE_PATTERNS
from codeality_py.traversal.walk_root import walk_root


def holds_only_tests(directory: Path) -> bool:
    """Return whether every module is a test and every ``__init__.py`` is empty.

    A package may keep its tests beside its code, or its code in the
    ``__init__.py``, so one module of any other kind makes it a product.
    """
    files = walk_root(directory, directory, None)
    packages = [path for path in files if path.name == "__init__.py"]
    modules = [path for path in files if path.name != "__init__.py"]

    def declares_nothing(path: Path) -> bool:
        try:
            body = ast.parse(path.read_bytes()).body
        except (SyntaxError, ValueError, OSError):
            return False
        return all(
            isinstance(node, ast.Expr) and isinstance(node.value, ast.Constant) for node in body
        )

    return (
        bool(modules)
        and all(
            matches_any_pattern(path.relative_to(directory).as_posix(), TEST_FILE_PATTERNS)
            for path in modules
        )
        and all(declares_nothing(path) for path in packages)
    )
