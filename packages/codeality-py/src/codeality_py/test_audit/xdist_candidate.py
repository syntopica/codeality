"""Observation: a large suite that does not run in parallel."""

from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings
from codeality_py.test_audit.audit_observation import AuditObservation

# Below this many test files, worker start-up costs about what parallelism saves.
_MIN_TEST_FILES = 40


def xdist_candidate(
    tests: tuple[Path, ...], settings: PytestSettings
) -> tuple[AuditObservation, ...]:
    """Return an observation when a large suite does not pass ``-n`` to pytest.

    It is an observation, not a finding: tests that share a database or a port
    cannot run in parallel, and only the owner knows.
    """
    if len(tests) < _MIN_TEST_FILES:
        return ()
    if any(
        option == "-n" or option.startswith(("-n", "--numprocesses", "--dist"))
        for option in settings.addopts
    ):
        return ()
    return (
        AuditObservation(
            name="xdist-candidate",
            message=(
                f"{len(tests)} test files run serially; pytest-xdist (-n auto) may cut the "
                "wall time if the tests share no database, port or file"
            ),
        ),
    )
