"""Finding: pytest walks directories that hold no test."""

from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings
from codeality_py.test_audit.audit_finding import AuditFinding
from codeality_py.test_audit.walked_directories import walked_directories

# A handful of stray directories is noise; hundreds is a collection that walks
# a vendored tree or a data directory on every run.
_MIN_WASTED_DIRECTORIES = 100


def missing_testpaths(root: Path, settings: PytestSettings) -> tuple[AuditFinding, ...]:
    """Return a finding when there is no ``testpaths`` and the walk wastes directories.

    The finding is the measurement, not the missing option: pytest already skips
    ``.venv``, ``venv`` and ``node_modules`` by default, so a project with a
    tidy tree loses nothing by omitting ``testpaths``.
    """
    if settings.testpaths:
        return ()
    wasted = walked_directories(root, settings.python_files, settings.norecursedirs)
    total = sum(wasted.values())
    if total < _MIN_WASTED_DIRECTORIES:
        return ()
    largest = sorted(wasted.items(), key=lambda item: item[1], reverse=True)[:5]
    return (
        AuditFinding(
            rule="missing-testpaths",
            message=(
                f"pytest has no testpaths and walks {total} directories that hold no test; "
                "set testpaths to the test directories"
            ),
            evidence=tuple(f"{name}/: {count} directories" for name, count in largest),
        ),
    )
