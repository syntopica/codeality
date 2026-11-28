"""Render the notice shown after an upgrade."""

from codeality_py.changes.release_section import ReleaseSection
from codeality_py.changes.split_action_required import split_action_required


def format_upgrade_notice(
    name: str, old: str, new: str, sections: list[ReleaseSection], link: str
) -> str:
    """Put what must be done first, then the notes of each release passed, newest first."""
    actions: list[str] = []
    notes = [f"{name} {old} -> {new}"]
    if not sections:
        notes.append(f"  no changelog entries shipped, see {link}")
    for section in sections:
        action, rest = split_action_required(section.body)
        if action:
            actions.append(f"{name} {section.label}\n{action}")
        if rest:
            indented = "\n".join(f"    {line}" if line else "" for line in rest.splitlines())
            notes.append(f"  {section.label}\n{indented}")
    head = f"ACTION REQUIRED\n\n{chr(10).join(actions)}\n\n" if actions else ""
    return f"{head}Changes\n\n" + "\n".join(notes)
