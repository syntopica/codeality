"""A file name that any terminal accepts."""

import os


def printable_name(name: str) -> str:
    r"""Return ``name`` with every byte that is not UTF-8 written as ``\xNN``.

    git and the file system allow such names, and printing one to a UTF-8
    stream raises an error.
    """
    return os.fsencode(name).decode("utf-8", errors="backslashreplace")
