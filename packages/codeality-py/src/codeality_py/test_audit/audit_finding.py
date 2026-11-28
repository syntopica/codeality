"""One thing the audit asks to change."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AuditFinding:
    """A finding is an error: it carries the evidence that makes it checkable."""

    rule: str
    message: str
    evidence: tuple[str, ...]
