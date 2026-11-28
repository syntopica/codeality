"""The files that importing a dotted module name executes."""

from pathlib import Path


def module_files(base: Path, parts: tuple[str, ...]) -> tuple[Path, ...]:
    """Return the package ``__init__`` files and the module file the name reaches under ``base``.

    Importing ``a.b.c`` runs ``a/__init__.py`` and ``a/b/__init__.py`` first.
    A part that exists nowhere ends the walk, so a name that is not first-party
    resolves to nothing.
    """
    found: list[Path] = []
    current = base
    if not parts and (base / "__init__.py").is_file():
        return (base / "__init__.py",)
    for part in parts:
        package = current / part
        if (package / "__init__.py").is_file():
            found.append(package / "__init__.py")
        elif (current / f"{part}.py").is_file():
            found.append(current / f"{part}.py")
            break
        elif not package.is_dir():
            break
        current = package
    return tuple(found)
