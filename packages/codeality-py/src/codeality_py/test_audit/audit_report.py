"""Everything one audit run found."""

from dataclasses import dataclass

from codeality_py.test_audit.audit_finding import AuditFinding
from codeality_py.test_audit.audit_observation import AuditObservation


@dataclass(frozen=True, slots=True)
class AuditReport:
    """The findings, which fail the command, and the observations, which never do."""

    findings: tuple[AuditFinding, ...] = ()
    observations: tuple[AuditObservation, ...] = ()
