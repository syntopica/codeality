"""Whether a directory is an environment, a cache or build output."""

from pathlib import Path

from codeality_py.traversal.default_excludes import DEFAULT_EXCLUDES

# Names a real package also uses, as in ``src/app/env``.
_AMBIGUOUS = {"build", "dist", "env", "venv"}


def is_skipped_directory(directory: Path, project_root: Path) -> bool:
    """Return whether the scan leaves this directory out."""
    if directory.name not in DEFAULT_EXCLUDES:
        return False
    is_nested_package = directory.parent != project_root and (directory / "__init__.py").is_file()
    return not (directory.name in _AMBIGUOUS and is_nested_package)
