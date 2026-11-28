"""The directories an absolute import is resolved against."""

from pathlib import Path


def search_roots(
    root: Path, source_roots: tuple[str, ...], pythonpath: tuple[str, ...]
) -> tuple[Path, ...]:
    """Return the project root, its source roots and pytest's ``pythonpath`` entries."""
    candidates = (root, *(root / name for name in (*source_roots, *pythonpath)))
    return tuple(dict.fromkeys(path.resolve() for path in candidates if path.is_dir()))
