"""Whether a directory under a source root holds the tests."""

from pathlib import Path

from codeality_py.config.holds_only_tests import holds_only_tests


def is_test_directory(directory: Path) -> bool:
    """Return whether it is named ``tests`` or ``test``, or holds nothing but tests."""
    return directory.name in {"tests", "test"} or (
        (directory / "__init__.py").is_file() and holds_only_tests(directory)
    )
