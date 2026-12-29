"""The tests of a project of plain modules are not part of its coverage."""

import subprocess
import sys
import tomllib
from pathlib import Path

from codeality_py.config.load_config import load_config
from codeality_py.gate.gate_stages import gate_stages
from codeality_py.init.apply_init import apply_init
from codeality_py.init.plan_init import plan_init


def _project(root: Path, files: dict[str, str], pyproject: str = "") -> None:
    files = {"pyproject.toml": f'[project]\nname = "demo"\n{pyproject}', **files}
    for name, content in files.items():
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        (root / name).write_text(content, encoding="utf-8")
    apply_init(plan_init(root, "lib", with_ci=False), force=False)


def _coverage_run(root: Path) -> dict:
    document = tomllib.loads((root / "pyproject.toml").read_text(encoding="utf-8"))
    return document["tool"]["coverage"]["run"]


def test_the_gate_fails_when_only_the_tests_cover_themselves(tmp_path: Path) -> None:
    untested = "def total() -> int:\n" + "    x = 1\n" * 20 + "    return x\n"
    statements = "def test_nothing() -> None:\n" + "    x = 1\n" * 200
    _project(
        tmp_path,
        {"calc.py": untested, "tests/__init__.py": "", "tests/test_calc.py": statements},
    )
    pytest_stage = next(s for s in gate_stages(load_config(tmp_path)) if s.name == "pytest")
    run = subprocess.run(
        (sys.executable, "-m", *pytest_stage.command, "-p", "no:cacheprovider", "-o", "addopts="),
        cwd=tmp_path,
        capture_output=True,
        text=True,
        check=False,
    )
    assert run.returncode != 0, run.stdout
    assert "Required test coverage of 80" in run.stdout, run.stderr


def test_a_src_layout_gets_no_omit(tmp_path: Path) -> None:
    _project(tmp_path, {"src/app/__init__.py": "", "tests/test_a.py": ""})
    assert "omit" not in _coverage_run(tmp_path)


def test_a_test_root_holding_product_code_is_measured(tmp_path: Path) -> None:
    pytest_config = '[tool.pytest.ini_options]\ntestpaths = ["checks"]\n'
    _project(tmp_path, {"app.py": "", "checks/run.py": "x = 1\n"}, pytest_config)
    assert "omit" not in _coverage_run(tmp_path)


def test_a_coverage_table_of_the_project_is_kept(tmp_path: Path) -> None:
    own = '[tool.coverage.run]\nomit = ["gen/*"]\n'
    _project(tmp_path, {"app.py": "", "tests/test_a.py": ""}, own)
    assert _coverage_run(tmp_path) == {"omit": ["gen/*"]}
