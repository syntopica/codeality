"""test-audit reports findings as errors and observations as information."""

import json
from pathlib import Path

from click.testing import CliRunner

from codeality_py.cli import cli


def _write(root: Path, name: str, body: str) -> None:
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(body, encoding="utf-8")


def _run(project: Path, *extra: str):
    return CliRunner().invoke(cli, ["test-audit", "--project", str(project), *extra])


def test_a_clean_project_reports_nothing(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    result = _run(tmp_path)
    assert result.exit_code == 0
    assert "nothing to report" in result.output


def test_coverage_in_addopts_is_a_finding(tmp_path: Path) -> None:
    _write(tmp_path, "pytest.ini", "[pytest]\naddopts = -q --cov=pkg\ntestpaths = tests\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    result = _run(tmp_path)
    assert result.exit_code == 1
    assert "coverage-in-addopts" in result.output
    assert "--cov=pkg" in result.output


def test_a_real_sleep_is_a_finding_with_its_line(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(tmp_path, "tests/test_a.py", "import time\n\n\ndef test_a():\n    time.sleep(2)\n")
    result = _run(tmp_path)
    assert result.exit_code == 1
    assert "tests/test_a.py:5: sleep(2)" in result.output


def test_a_short_sleep_and_a_computed_sleep_are_not_findings(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(
        tmp_path,
        "tests/test_a.py",
        "import time\n\nDELAY = 3\n\n\ndef sleep(n):\n    return n\n\n\ndef test_a():\n"
        "    time.sleep(0.01)\n    time.sleep(DELAY)\n    sleep(5)\n",
    )
    assert _run(tmp_path).exit_code == 0


def test_missing_testpaths_needs_many_wasted_directories(tmp_path: Path) -> None:
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    for number in range(120):
        _write(tmp_path, f"vendor/pkg{number}/data.txt", "x")
    result = _run(tmp_path)
    assert result.exit_code == 1
    assert "missing-testpaths" in result.output
    assert "vendor/" in result.output


def test_a_tidy_tree_without_testpaths_is_not_a_finding(tmp_path: Path) -> None:
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    assert _run(tmp_path).exit_code == 0


def test_a_large_serial_suite_is_an_observation_only(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    for number in range(45):
        _write(tmp_path, f"tests/test_{number}.py", "def test_a():\n    pass\n")
    result = _run(tmp_path)
    assert result.exit_code == 0
    assert "xdist-candidate" in result.output


def test_xdist_in_addopts_silences_the_observation(tmp_path: Path) -> None:
    _write(tmp_path, "pytest.ini", "[pytest]\naddopts = -n auto\ntestpaths = tests\n")
    for number in range(45):
        _write(tmp_path, f"tests/test_{number}.py", "def test_a():\n    pass\n")
    assert "xdist-candidate" not in _run(tmp_path).output


def test_a_hook_running_the_suite_is_an_observation(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    _write(
        tmp_path, "lefthook.yml", "pre-commit:\n  commands:\n    test:\n      run: uv run pytest\n"
    )
    result = _run(tmp_path)
    assert result.exit_code == 0
    assert "hook-runs-full-gate" in result.output
    assert "lefthook.yml:4" in result.output


def test_a_hook_running_affected_is_not_flagged(tmp_path: Path) -> None:
    _write(tmp_path, "pyproject.toml", "[tool.pytest.ini_options]\ntestpaths = ['tests']\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    _write(
        tmp_path,
        "lefthook.yml",
        "pre-commit:\n  commands:\n    test:\n      run: codeality-py affected\n",
    )
    assert "hook-runs-full-gate" not in _run(tmp_path).output


def test_json_output_has_a_schema_version(tmp_path: Path) -> None:
    _write(tmp_path, "pytest.ini", "[pytest]\naddopts = --cov\ntestpaths = tests\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    document = json.loads(_run(tmp_path, "--json").output)
    assert document["schemaVersion"] == 1
    assert document["findings"][0]["rule"] == "coverage-in-addopts"


def test_a_coverage_report_option_alone_collects_nothing(tmp_path: Path) -> None:
    _write(tmp_path, "pytest.ini", "[pytest]\naddopts = --cov-report=xml\ntestpaths = tests\n")
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    assert "coverage-in-addopts" not in _run(tmp_path).output


def test_an_environment_folder_is_not_walked(tmp_path: Path) -> None:
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    _write(tmp_path, "py312/pyvenv.cfg", "")
    for number in range(120):
        _write(tmp_path, f"py312/lib/p{number}/m.py", "")
        _write(tmp_path, f"src/p{number}/__pycache__/m.pyc", "") if number < 40 else None
    assert "missing-testpaths" not in _run(tmp_path).output


def test_a_sleep_in_a_test_inside_the_package_is_found(tmp_path: Path) -> None:
    _write(tmp_path, "tests/test_a.py", "def test_a():\n    pass\n")
    _write(tmp_path, "blog/test_b.py", "import time\n\n\ndef test_b():\n    time.sleep(2)\n")
    assert "blog/test_b.py:5: sleep(2)" in _run(tmp_path).output
