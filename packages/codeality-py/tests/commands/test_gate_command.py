"""gate refuses a bad configuration before running any stage."""

import errno
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli
from codeality_py.gate import run_gate as run_gate_module
from codeality_py.gate.stage import Stage
from codeality_py.gate.stage_kind import StageKind

_PASSING_STAGE = Stage("only-stage", StageKind.REQUIRED, ("true",))


def test_a_bad_budget_variable_is_a_configuration_error_not_a_crash(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / "src").mkdir()
    monkeypatch.setenv("CODEALITY_PY_TEST_BUDGET_SECONDS", "ten minutes")
    result = CliRunner().invoke(cli, ["gate", "--project", str(tmp_path)])
    assert result.exit_code == 2
    assert result.exception is None or isinstance(result.exception, SystemExit)
    assert "configuration error: CODEALITY_PY_TEST_BUDGET_SECONDS" in result.output


def test_a_stamp_that_cannot_be_written_does_not_stop_the_stages(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def refuse(**_: object) -> None:
        raise OSError(errno.EROFS, "Read-only file system")

    (tmp_path / "src").mkdir()
    monkeypatch.delenv("CI", raising=False)
    monkeypatch.setattr("tempfile.mkstemp", refuse)
    monkeypatch.setattr(run_gate_module, "gate_stages", lambda _: (_PASSING_STAGE,))
    result = CliRunner().invoke(cli, ["gate", "--project", str(tmp_path)])
    assert result.exit_code == 0
    assert result.stderr.count("not updated") == 1
    assert "only-stage" in result.stdout


def test_a_missing_test_root_is_named(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    (tmp_path / "src").mkdir()
    monkeypatch.setattr(run_gate_module, "gate_stages", lambda _: (_PASSING_STAGE,))
    result = CliRunner().invoke(cli, ["gate", "--project", str(tmp_path)])
    assert result.exit_code == 0
    assert "warning: test root tests does not exist" in result.stderr
