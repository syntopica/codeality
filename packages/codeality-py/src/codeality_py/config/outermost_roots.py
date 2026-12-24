"""Drop the roots another root already covers."""

from pathlib import PurePosixPath


def outermost_roots(roots: tuple[str, ...]) -> tuple[str, ...]:
    """Return the roots in order, without repeats and without one inside another.

    mypy sees one file under two module names when two roots overlap, so the
    outer root stands for both and no file is left out.
    """
    paths = tuple(dict.fromkeys(PurePosixPath(root) for root in roots))
    return tuple(
        str(path)
        for path in paths
        if not any(path != other and path.is_relative_to(other) for other in paths)
    )
