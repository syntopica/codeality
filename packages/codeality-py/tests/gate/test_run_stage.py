"""A stage's output is read whatever bytes the tool prints."""

import sys
from pathlib import Path

from codeality_py.gate.run_stage import run_stage
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind


def test_output_that_is_not_utf8_does_not_stop_the_gate(tmp_path: Path) -> None:
    script = "import sys; sys.stdout.buffer.write(b'caf\\xe9'); sys.exit(1)"
    stage = Stage("tool", StageKind.REQUIRED, (sys.executable, "-c", script))
    assert run_stage(stage, tmp_path).detail == "caf\N{REPLACEMENT CHARACTER}"
