"""Read the imports a Python file performs."""

import ast
from pathlib import Path

from codeality_py.imports.dynamic_import_name import dynamic_import_name
from codeality_py.imports.import_reference import ImportReference


def parse_imports(path: Path) -> tuple[ImportReference, ...]:
    """Return every import in the file, nested ones and literal dynamic ones included.

    A file that cannot be read or parsed has no imports here; the structural
    ``check`` reports the parse error. Imports under ``TYPE_CHECKING`` or inside
    functions count too: tracing too much only runs a test that was not needed.
    """
    try:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    except (SyntaxError, ValueError, OSError):
        return ()
    found: list[ImportReference] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            found.extend(ImportReference(0, alias.name) for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            names = tuple(alias.name for alias in node.names)
            found.append(ImportReference(node.level, node.module or "", names))
        elif isinstance(node, ast.Call):
            name = dynamic_import_name(node)
            if name:
                found.append(ImportReference(0, name))
    return tuple(found)
