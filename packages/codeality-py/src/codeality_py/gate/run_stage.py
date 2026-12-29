"""Run one stage and classify how it ended."""

import os
import shutil
import subprocess
import time
from pathlib import Path

from codeality_py.affected.repository_discovery_env import repository_discovery_env
from codeality_py.gate.budget_note import budget_note
from codeality_py.gate.build_stage_result import build_stage_result
from codeality_py.gate.over_budget_detail import over_budget_detail
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind
from codeality_py.gate.stage_output_tail import stage_output_tail
from codeality_py.gate.stage_result import StageResult
from codeality_py.gate.stage_status import StageStatus


def run_stage(stage: Stage, project_root: Path) -> StageResult:
    """Return the stage result.

    A required tool that is not installed is FAILED_TO_RUN, not a skip: a
    gate that silently omits a check and still reports success is worse than
    no gate. The same goes for a tool that ran and says it could not check. A
    missing shadow tool is different - it is advisory by design
    and optional to install, so its absence is a skip, not an alarm.
    """
    executable = shutil.which(stage.command[0])
    if executable is None:
        if stage.kind is StageKind.SHADOW:
            return build_stage_result(
                stage,
                StageStatus.SKIPPED_NOT_APPLICABLE,
                0,
                0.0,
                "not installed; shadow stages are optional",
            )
        return build_stage_result(
            stage, StageStatus.FAILED_TO_RUN, 127, 0.0, "executable not found"
        )
    started = time.monotonic()
    completed = subprocess.run(
        (executable, *stage.command[1:]),
        cwd=project_root,
        env=repository_discovery_env(os.environ),
        capture_output=True,
        text=True,
        errors="replace",
        check=False,
    )
    elapsed = time.monotonic() - started
    status = StageStatus.PASSED if completed.returncode == 0 else StageStatus.FINDINGS
    if completed.returncode in stage.unusable_codes:
        status = StageStatus.FAILED_TO_RUN
    # Both streams: deptry reports on stderr, and a failure whose detail is
    # empty leaves the reader with nothing but an exit code.
    output = "\n".join(
        part.strip() for part in (completed.stdout, completed.stderr) if part.strip()
    )
    # A passing budgeted stage names the budget it was held to and where
    # that came from, so a CI log shows whether an override was in force.
    detail = (
        budget_note(stage.budget_seconds, stage.budget_source)
        if completed.returncode == 0
        else stage_output_tail(output, stage.command)
    )
    hinted = not stage.hint_markers or any(marker in output for marker in stage.hint_markers)
    if completed.returncode != 0 and stage.failure_hint and hinted:
        detail = f"{stage.failure_hint}\n{detail}"
    # A suite that passes but takes longer than it may is a finding of its
    # own: the tail of its output holds pytest's slowest-durations table,
    # which is where fixing it starts.
    if status is StageStatus.PASSED and 0.0 < stage.budget_seconds < elapsed:
        status = StageStatus.OVER_BUDGET
        detail = over_budget_detail(stage, elapsed, output)
    return build_stage_result(stage, status, completed.returncode, elapsed, detail)
