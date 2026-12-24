"""Read one suppression marker."""

import re

from codeality_py.model.rule_code import RuleCode
from codeality_py.suppression.build_suppression import build_suppression
from codeality_py.suppression.suppression import Suppression

_INLINE = re.compile(r"#\s*codeality-py:\s*ignore\[(?P<code>[A-Z]{3}\d{3})\]")
_FILE_WIDE = re.compile(
    r"#\s*codeality-py:\s*ignore-file\[(?P<code>[A-Z]{3}\d{3})\](?:\s*reason:\s*(?P<reason>.+))?"
)
#: Rules that judge the whole file and report it at line 1. No statement
#: carries their finding, so no line-end comment can answer for it.
_WHOLE_FILE = frozenset({RuleCode.BPY001, RuleCode.BPY003, RuleCode.BPY004})


def parse_marker(marker: str, number: int) -> tuple[Suppression | None, str | None]:
    """Return the suppression in this marker, or a warning explaining why not."""
    file_wide = _FILE_WIDE.match(marker)
    if file_wide is not None:
        reason = (file_wide.group("reason") or "").strip()
        if not reason:
            return None, f"line {number}: ignore-file requires 'reason: <why>'"
        return build_suppression(file_wide.group("code"), None, reason, number)
    inline = _INLINE.match(marker)
    if inline is None:
        return None, None
    code = inline.group("code")
    if code in _WHOLE_FILE:
        return None, (
            f"line {number}: {code} judges the whole file; use "
            f"'ignore-file[{code}] reason: <why>' in place of 'ignore[{code}]'"
        )
    return build_suppression(code, number, None, number)
