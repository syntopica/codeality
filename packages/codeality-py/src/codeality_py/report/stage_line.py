"""The summary line of one gate stage, for the text report."""

from codeality_py.gate.budget_note import budget_note
from codeality_py.gate.stage_result import StageResult


def stage_line(stage: StageResult) -> str:
    """Return the status, name, duration and command, and the budget if any."""
    line = (
        f"{stage.status.value:>22}  {stage.name:<12} "
        f"{stage.duration_seconds:>7.2f}s  {' '.join(stage.command)}"
    )
    note = budget_note(stage.budget_seconds, stage.budget_source)
    return f"{line}  [{note}]" if note else line
