"""A report says so when it shows only the end of a stage's output."""

import json
import sys
from pathlib import Path

import pytest

from codeality_py.gate.gate_result import GateResult
from codeality_py.gate.over_budget_detail import over_budget_detail
from codeality_py.gate.run_stage import run_stage
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind
from codeality_py.report.render_gate_report import render_gate_report

_LINES = [f"module_{number}.py: {'x' * 100}" for number in range(200)]


def _failing(printed: str) -> Stage:
    script = f"import sys; sys.stdout.write({printed!r}); sys.exit(1)"
    return Stage("tool", StageKind.REQUIRED, (sys.executable, "-c", script))


@pytest.mark.parametrize("as_json", [False, True])
def test_a_long_output_starts_with_a_note_and_a_whole_line(tmp_path: Path, as_json: bool) -> None:
    result = run_stage(_failing("\n".join(_LINES)), tmp_path)
    note, first, *_, last = result.detail.split("\n")
    assert "characters left out above; run `" in note
    assert first in _LINES
    assert last == _LINES[-1]
    report = render_gate_report(GateResult((result,)), as_json)
    if as_json:
        assert json.loads(report)["stages"][0]["detail"] == result.detail
    else:
        assert f"tool (findings):\n{note}\n{first}\n" in report


def test_a_short_output_is_unchanged(tmp_path: Path) -> None:
    assert run_stage(_failing("a\nb"), tmp_path).detail == "a\nb"


def test_one_line_over_the_limit_is_still_shown(tmp_path: Path) -> None:
    assert run_stage(_failing("y" * 9000), tmp_path).detail.endswith("\n" + "y" * 8000)


def test_the_over_budget_detail_says_what_it_leaves_out() -> None:
    stage = Stage("pytest", StageKind.REQUIRED, ("pytest", "--durations=10"), 1.0, "default")
    _, note, first, *_ = over_budget_detail(stage, 2.0, "\n".join(_LINES)).split("\n")
    assert note.endswith("run `pytest --durations=10` to see all of it]")
    assert first in _LINES
