"""Split current findings into new, known and resolved."""

from codeality_py.baseline.baseline_file import BaselineFile
from codeality_py.baseline.classified_findings import ClassifiedFindings
from codeality_py.model.finding import Finding


def classify_findings(findings: tuple[Finding, ...], baseline: BaselineFile) -> ClassifiedFindings:
    """Return the findings split against the baseline.

    A baseline entry with no current finding is resolved, and reporting it is
    what stops dead debt being carried forever. A parse error has no
    fingerprint, so an empty one never matches.
    """
    recorded = baseline.entries - {""}
    new = tuple(finding for finding in findings if finding.fingerprint not in recorded)
    known = tuple(finding for finding in findings if finding.fingerprint in recorded)
    current = {finding.fingerprint for finding in known}
    resolved = tuple(sorted(baseline.entries - current))
    return ClassifiedFindings(new=new, known=known, resolved=resolved)
