"""Summarize measured pytest phase durations."""

from collections import defaultdict
from operator import itemgetter

from codeality_py.test_audit.audit_finding import AuditFinding
from codeality_py.test_audit.audit_observation import AuditObservation
from codeality_py.test_audit.audit_report import AuditReport


def phase_report(phases: list[tuple[str, str, float]]) -> AuditReport:
    """Compare setup with call time and rank node IDs by total measured time.

    Setup under 50 ms in the whole run is noise, not a finding: the times are
    totals, so many small setups still count once they add up.
    """
    minimum_setup = 0.05
    totals: defaultdict[str, float] = defaultdict(float)
    tests: defaultdict[str, float] = defaultdict(float)
    for node, phase, seconds in phases:
        totals[phase] += seconds
        tests[node] += seconds
    total = sum(totals.values())
    share = totals["setup"] / total if total else 0
    evidence = tuple(f"{phase}: {totals[phase]:.6f}s" for phase in ("setup", "call", "teardown"))
    finding = AuditFinding("setup-dominates", "Fixture setup exceeded test call time.", evidence)
    return AuditReport(
        findings=(finding,) if totals["setup"] > max(totals["call"], minimum_setup) else (),
        observations=(
            AuditObservation("phase-times", f"Setup used {share:.1%} of measured time.", evidence),
            AuditObservation(
                "slowest-tests",
                "Tests ranked by setup, call and teardown combined.",
                tuple(
                    f"{seconds:.6f}s {node}"
                    for node, seconds in sorted(tests.items(), key=itemgetter(1), reverse=True)[:10]
                ),
            ),
        ),
    )
