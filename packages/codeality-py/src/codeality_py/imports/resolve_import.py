"""Find the project files one import reaches."""

from pathlib import Path

from codeality_py.imports.import_reference import ImportReference
from codeality_py.imports.module_files import module_files


def resolve_import(
    reference: ImportReference, importer: Path, roots: tuple[Path, ...]
) -> tuple[Path, ...]:
    """Return the first-party files the import executes, from every root it could use.

    An absolute import is tried under each search root and beside the importer,
    which is how a script run from its own directory sees a sibling by bare
    name. A name in ``from m import n`` may be a submodule, so ``m.n`` is tried
    as well. Every root is tried rather than the first hit: reaching too many
    files only runs an extra test.
    """
    if reference.level:
        parent = importer.parent
        for _ in range(reference.level - 1):
            parent = parent.parent
        bases: tuple[Path, ...] = (parent,)
    else:
        bases = (*roots, importer.parent)
    parts = tuple(reference.module.split(".")) if reference.module else ()
    found: dict[Path, None] = {}
    for base in bases:
        for names in ((), *((name,) for name in reference.names if name != "*")):
            found.update(dict.fromkeys(module_files(base, (*parts, *names))))
    return tuple(found)
