"""Observation: a git hook runs the whole gate."""

import re
from pathlib import Path

from codeality_py.test_audit.audit_observation import AuditObservation

_HOOK_FILES = (
    "lefthook.yml",
    "lefthook.yaml",
    ".husky/pre-commit",
    ".husky/pre-push",
    ".githooks/pre-commit",
    ".githooks/pre-push",
)
_FULL_GATE = re.compile(r"codeality-py\s+gate\b|\bpytest\b(?![^\n]*affected)")


def hook_runs_full_gate(root: Path) -> tuple[AuditObservation, ...]:
    """Return an observation per hook file that runs the gate or pytest.

    A pre-commit hook that runs the full suite makes every commit pay for
    tests the change cannot reach; ``codeality-py affected`` runs the reached ones.
    """
    found: list[str] = []
    for name in _HOOK_FILES:
        path = root / name
        if not path.is_file():
            continue
        for number, line in enumerate(
            path.read_text(encoding="utf-8", errors="replace").splitlines(), 1
        ):
            if not line.lstrip().startswith("#") and _FULL_GATE.search(line):
                found.append(f"{name}:{number}: {line.strip()}")
    if not found:
        return ()
    return (
        AuditObservation(
            name="hook-runs-full-gate",
            message="a git hook runs the whole suite; `codeality-py affected` runs only the reached tests",
            evidence=tuple(found),
        ),
    )
