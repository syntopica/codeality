"""Build the import graph reachable from a set of files."""

from pathlib import Path

from codeality_py.imports.implicit_dependencies import implicit_dependencies
from codeality_py.imports.parse_imports import parse_imports
from codeality_py.imports.resolve_import import resolve_import


def build_import_graph(
    starts: tuple[Path, ...], roots: tuple[Path, ...], project_root: Path
) -> dict[Path, tuple[Path, ...]]:
    """Return each reachable file mapped to the project files it depends on.

    Each file is parsed once, however many tests reach it.
    """
    graph: dict[Path, tuple[Path, ...]] = {}
    pending = list(starts)
    while pending:
        file = pending.pop()
        if file in graph:
            continue
        edges = dict.fromkeys(
            (
                *(
                    target
                    for reference in parse_imports(file)
                    for target in resolve_import(reference, file, roots)
                ),
                *implicit_dependencies(file, project_root),
            )
        )
        graph[file] = tuple(path for path in edges if path != file)
        pending.extend(path for path in graph[file] if path not in graph)
    return graph
