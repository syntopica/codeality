"""Render an audit report as text or JSON."""

import json

from codeality_py.test_audit.audit_report import AuditReport


def render_audit_report(report: AuditReport, *, as_json: bool) -> str:
    """Return the report, one finding or observation per block."""
    if as_json:
        return json.dumps(
            {
                "schemaVersion": 1,
                "findings": [
                    {"rule": f.rule, "message": f.message, "evidence": list(f.evidence)}
                    for f in report.findings
                ],
                "observations": [
                    {"name": o.name, "message": o.message, "evidence": list(o.evidence)}
                    for o in report.observations
                ],
            },
            indent=2,
        )
    lines: list[str] = []
    for finding in report.findings:
        lines.extend(
            (f"finding {finding.rule}: {finding.message}", *(f"  {e}" for e in finding.evidence))
        )
    for observation in report.observations:
        lines.extend(
            (
                f"observation {observation.name}: {observation.message}",
                *(f"  {e}" for e in observation.evidence),
            )
        )
    return "\n".join(lines) if lines else "test-audit: nothing to report"
