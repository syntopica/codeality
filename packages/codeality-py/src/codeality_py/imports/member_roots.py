"""The projects of a workspace that hold some test files."""

from pathlib import Path

_MANIFESTS = ("pyproject.toml", "setup.py", "setup.cfg")


def member_roots(tests: tuple[Path, ...], project_root: Path) -> tuple[str, ...]:
    """Return each nested project above a test, and its ``src``, relative to the root.

    A workspace installs its members, so the tests of ``packages/a`` import
    from ``packages/a/src`` without any path in the pytest configuration.
    """
    above = {
        parent for test in tests for parent in test.parents if test.is_relative_to(project_root)
    }
    members = sorted(
        directory.relative_to(project_root).as_posix()
        for directory in above
        if directory != project_root
        and directory.is_relative_to(project_root)
        and any((directory / name).is_file() for name in _MANIFESTS)
    )
    return tuple(root for member in members for root in (member, f"{member}/src"))
