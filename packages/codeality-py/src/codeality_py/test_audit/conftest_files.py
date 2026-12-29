"""The ``conftest.py`` files pytest loads for a set of tests."""

from pathlib import Path


def conftest_files(tests: tuple[Path, ...], root: Path) -> tuple[Path, ...]:
    """Return each ``conftest.py`` between the project root and a test, once."""
    directories = dict.fromkeys(
        parent for test in tests for parent in test.parents if parent.is_relative_to(root)
    )
    return tuple(
        path for directory in sorted(directories) if (path := directory / "conftest.py").is_file()
    )
