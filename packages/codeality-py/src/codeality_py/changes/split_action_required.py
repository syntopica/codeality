"""Separate the `### Action required` subsection of a release."""

import re

_ACTION = re.compile(r"^#{3,4} action required\s*$", re.IGNORECASE)
_ANY_HEADING = re.compile(r"^#{1,4} ")


def split_action_required(body: str) -> tuple[str, str]:
    """Return (action, rest): what the person upgrading must do, and the other notes."""
    action: list[str] = []
    rest: list[str] = []
    in_action = False
    for line in body.splitlines():
        if _ACTION.match(line):
            in_action = True
            continue
        if _ANY_HEADING.match(line):
            in_action = False
        (action if in_action else rest).append(line)
    return "\n".join(action).strip(), "\n".join(rest).strip()
