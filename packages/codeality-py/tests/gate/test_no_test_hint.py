"""The "no test file" hint speaks only when pytest ran nothing."""

from dataclasses import replace
from pathlib import Path

import pytest

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.gate.gate_stages import gate_stages
from codeality_py.gate.run_stage import run_stage

_HINT = "the project has no test file"
_DOCTEST = 'def one():\n    """Return one.\n\n    >>> one()\n    2\n    """\n    return 1\n'


def _detail(root: Path, threshold: int | None) -> str:
    config = BaselineConfig(project_root=root, source_roots=("blog",))
    config = replace(config, coverage_threshold=threshold)
    stage = next(stage for stage in gate_stages(config) if stage.name == "pytest")
    return run_stage(stage, root).detail


def _write(root: Path, module: str, addopts: str) -> None:
    (root / "blog").mkdir()
    (root / "blog" / "__init__.py").write_text("", encoding="utf-8")
    (root / "blog" / "one.py").write_text(module, encoding="utf-8")
    (root / "pytest.ini").write_text(f"[pytest]\naddopts = {addopts}\n", encoding="utf-8")


@pytest.mark.parametrize("threshold", [None, 80])
def test_a_project_without_tests_is_told(tmp_path: Path, threshold: int | None) -> None:
    _write(tmp_path, "ONE = 1\n", "")
    assert _detail(tmp_path, threshold).startswith(_HINT)


def test_a_failing_doctest_is_not_called_a_missing_test(tmp_path: Path) -> None:
    _write(tmp_path, _DOCTEST, "--doctest-modules")
    detail = _detail(tmp_path, None)
    assert "1 failed" in detail
    assert _HINT not in detail
