"""The import a call with a literal module name performs."""

import ast

from codeality_py.imports.call_text_argument import call_text_argument
from codeality_py.imports.import_reference import ImportReference

# Each call and the name its module argument has when passed by keyword.
_MODULE_PARAMETERS = {"import_module": "name", "__import__": "name", "importorskip": "modname"}


def dynamic_import_reference(node: ast.Call) -> ImportReference | None:
    """Return what ``import_module``, ``__import__`` or ``importorskip`` loads.

    ``None`` means the call is not such an import, or its module name is not a
    literal; a computed name cannot be traced and is left to the map. A relative
    ``import_module`` name is resolved against a literal ``package``, else
    against the importer's folder, which is what ``__package__`` names.
    """
    function = node.func
    name = function.attr if isinstance(function, ast.Attribute) else getattr(function, "id", "")
    if name not in _MODULE_PARAMETERS:
        return None
    module = call_text_argument(node, 0, _MODULE_PARAMETERS[name])
    if not module:
        return None
    rest = module.lstrip(".")
    level = len(module) - len(rest)
    package = call_text_argument(node, 1, "package") if name == "import_module" else ""
    if not level or not package:
        return ImportReference(level, rest)
    parts = package.split(".")
    if level > len(parts):
        return None
    parts = parts[: len(parts) - level + 1]
    return ImportReference(0, ".".join((*parts, rest) if rest else parts))
