"""Whether a directory name is the usual one for tests."""


def is_test_directory(name: str) -> bool:
    """Return whether the name is ``tests`` or ``test``."""
    return name in {"tests", "test"}
