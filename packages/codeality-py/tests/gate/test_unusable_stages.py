"""A tool that could not check is told apart from one that found something."""

from pathlib import Path

import pytest

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.gate.gate_result import GateResult
from codeality_py.gate.gate_stages import gate_stages
from codeality_py.gate.run_stage import run_stage
from codeality_py.gate.stage_status import StageStatus
from codeality_py.report.exit_code import ExitCode

_STATIC = ("ruff", "ruff-format", "mypy", "codeality-py")


@pytest.fixture
def project(tmp_path: Path) -> Path:
    (tmp_path / "src").mkdir()
    (tmp_path / "tests").mkdir()
    (tmp_path / "src" / "parser.py").write_text("class Parser:\n    pass\n", encoding="utf-8")
    return tmp_path


def _run(project: Path) -> tuple[ExitCode, dict[str, StageStatus]]:
    """Run the static stages with the real tools."""
    stages = [stage for stage in gate_stages(BaselineConfig(project)) if stage.name in _STATIC]
    result = GateResult(tuple(run_stage(stage, project) for stage in stages))
    return result.exit_code(), {stage.name: stage.status for stage in result.stages}


def test_a_file_that_is_not_utf8_exits_3(project: Path) -> None:
    (project / "src" / "legacy.py").write_bytes(b"# caf\xe9\n")
    code, statuses = _run(project)
    assert statuses["codeality-py"] is StageStatus.FAILED_TO_RUN
    assert code is ExitCode.INFRASTRUCTURE


def test_a_ruff_configuration_that_is_not_toml_exits_3(project: Path) -> None:
    (project / "ruff.toml").write_text("line-length = \n", encoding="utf-8")
    code, statuses = _run(project)
    assert statuses["ruff"] is StageStatus.FAILED_TO_RUN
    assert statuses["codeality-py"] is StageStatus.PASSED
    assert code is ExitCode.INFRASTRUCTURE


def test_a_syntax_error_is_a_finding_in_every_stage(project: Path) -> None:
    """ruff format and mypy exit 2 for it, the code others keep for an outage."""
    (project / "src" / "broken.py").write_text("def broken(:\n", encoding="utf-8")
    code, statuses = _run(project)
    assert set(statuses.values()) == {StageStatus.FINDINGS}
    assert code is ExitCode.FINDINGS
