"""Read the imports a Python file performs."""

import ast
from pathlib import Path

from codeality_py.imports.dynamic_import_reference import dynamic_import_reference
from codeality_py.imports.import_reference import ImportReference
from codeality_py.imports.pytest_plugin_names import pytest_plugin_names


def parse_imports(path: Path) -> tuple[ImportReference, ...]:
    """Return every import in the file, nested ones and literal dynamic ones included.

    A file that cannot be read or parsed has no imports here; the structural
    ``check`` reports the parse error. Imports under ``TYPE_CHECKING`` or inside
    functions count too, and so do the modules ``pytest_plugins`` names: tracing
    too much only runs a test that was not needed.
    """
    try:
        tree = ast.parse(path.read_bytes(), filename=str(path))
    except (SyntaxError, ValueError, OSError, RecursionError):
        return ()
    found: list[ImportReference] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            found.extend(ImportReference(0, alias.name) for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            names = tuple(alias.name for alias in node.names)
            found.append(ImportReference(node.level, node.module or "", names))
        elif isinstance(node, ast.Assign | ast.AnnAssign):
            found.extend(ImportReference(0, name) for name in pytest_plugin_names(node))
        elif isinstance(node, ast.Call):
            reference = dynamic_import_reference(node)
            if reference:
                found.append(reference)
    return tuple(found)
