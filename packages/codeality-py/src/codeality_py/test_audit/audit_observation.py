"""One thing worth knowing that asks for no change."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AuditObservation:
    """An observation never fails the command."""

    name: str
    message: str
    evidence: tuple[str, ...] = ()
