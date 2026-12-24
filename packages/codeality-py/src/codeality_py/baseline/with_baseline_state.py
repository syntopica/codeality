"""Mark each finding as new or as recorded debt."""

from dataclasses import replace

from codeality_py.baseline.baseline_file import BaselineFile
from codeality_py.baseline.classify_findings import classify_findings
from codeality_py.model.finding import Finding


def with_baseline_state(
    findings: tuple[Finding, ...], baseline: BaselineFile
) -> tuple[Finding, ...]:
    """Return the findings in order, the recorded ones marked ``known``."""
    known = frozenset(classify_findings(findings, baseline).known)
    return tuple(
        replace(finding, baseline_state="known") if finding in known else finding
        for finding in findings
    )
