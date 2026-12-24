"""Find the suppression, if any, that covers a finding."""

from codeality_py.model.finding import Finding
from codeality_py.model.rule_code import RuleCode
from codeality_py.suppression.suppression import Suppression

NEVER_SUPPRESSIBLE = frozenset({RuleCode.BPY000})
#: Rules about one literal, whose closing line may carry the comment: on the
#: opening line of a triple-quoted string it would be part of the string. The
#: end of a unit finding is the end of the whole class, so it does not count.
_CLOSING_LINE = frozenset({RuleCode.BPY006})


def covering_suppression(
    finding: Finding, suppressions: tuple[Suppression, ...]
) -> Suppression | None:
    """Return the suppression covering this finding, or None.

    A parse failure is never suppressible: a file that does not parse was not
    checked, and silence about it would be a lie.
    """
    if finding.code in NEVER_SUPPRESSIBLE:
        return None
    lines = {None, finding.location.line}
    if finding.code in _CLOSING_LINE:
        lines.add(finding.location.end_line)
    for suppression in suppressions:
        if suppression.code is finding.code and suppression.line in lines:
            return suppression
    return None
