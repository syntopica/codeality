"""Finding: tests wait for real time."""

from pathlib import Path

from codeality_py.affected.printable_name import printable_name
from codeality_py.affected.relative_posix import relative_posix
from codeality_py.test_audit.audit_finding import AuditFinding
from codeality_py.test_audit.literal_sleeps import literal_sleeps

# Below this a sleep is a polling tick or a debounce, not a wait worth removing.
_MIN_SECONDS = 0.5


def real_sleep_in_tests(tests: tuple[Path, ...], root: Path) -> tuple[AuditFinding, ...]:
    """Return a finding listing every literal sleep of half a second or more.

    Each sleep is wall time the suite spends doing nothing, and it is added to
    every run. A computed duration is not read: only a literal is certain. A
    sleep is counted once, though one in a fixture may run for many tests.
    """
    hits = [
        (printable_name(relative_posix(test, root)), line, seconds)
        for test in tests
        for line, seconds in literal_sleeps(test)
        if seconds >= _MIN_SECONDS
    ]
    if not hits:
        return ()
    total = sum(seconds for _, _, seconds in hits)
    return (
        AuditFinding(
            rule="real-sleep-in-tests",
            message=(
                f"{len(hits)} test sleep(s) of {_MIN_SECONDS}s or more, {total:g}s of idle "
                "wall time if each runs once; inject a clock or wait on the event"
            ),
            evidence=tuple(f"{name}:{line}: sleep({seconds:g})" for name, line, seconds in hits),
        ),
    )
