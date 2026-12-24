"""Find the test roots of a project that does not declare them."""

from pathlib import Path

from codeality_py.config.pyproject_layout_hints import pyproject_layout_hints

_NAMES = ("tests", "test")


def discover_test_roots(project_root: Path) -> tuple[str, ...]:
    """Return the declared testpaths found on disk, else ``tests`` or ``test``."""
    _, tests = pyproject_layout_hints(project_root)
    existing = tuple(root for root in tests if (project_root / root).is_dir())
    if existing:
        return existing
    return next(((name,) for name in _NAMES if (project_root / name).is_dir()), (_NAMES[0],))
