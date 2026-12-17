"""What a stage that did not pass printed, for the text report."""

from codeality_py.gate.stage_result import StageResult
from codeality_py.gate.stage_status import StageStatus

_QUIET = (StageStatus.PASSED, StageStatus.SKIPPED_NOT_APPLICABLE)


def stage_output_block(stage: StageResult) -> str:
    """Return the titled output of a failing stage, or nothing for any other.

    The gate captures the output of every tool, so without this a CI log says
    only that a stage failed, and an outage reads like a real finding.
    """
    if stage.status in _QUIET or not stage.detail:
        return ""
    return f"\n\n{stage.name} ({stage.status.value}):\n{stage.detail}"
