"""affected finds the tests a bare pytest collects, wherever they are."""

import subprocess
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli

_CODE = "def value():\n    return 1\n"
_BROKEN = "def value():\n    return 2\n"


def _test_of(module: str) -> str:
    return f"from {module} import value\n\n\ndef test_value():\n    assert value() == 1\n"


def _write(root: Path, files: dict[str, str]) -> None:
    for name, body in files.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body, encoding="utf-8")


def _committed(root: Path, monkeypatch: pytest.MonkeyPatch, files: dict[str, str]) -> Path:
    for variable in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"):
        monkeypatch.delenv(variable, raising=False)
    _write(root, files)
    identity = ("-c", "user.name=t", "-c", "user.email=t@example.com")
    for args in (("init", "-q"), ("add", "-A"), ("commit", "-q", "-m", "init")):
        subprocess.run(("git", *identity, *args), cwd=root, check=True, capture_output=True)
    return root


def _affected(project: Path, *extra: str):
    return CliRunner().invoke(cli, ["affected", "--project", str(project), *extra])


_IN_PACKAGE = {"blog/__init__.py": "", "blog/x.py": _CODE, "blog/tests/__init__.py": ""}
_CASES = {
    "tests inside the package": (
        {**_IN_PACKAGE, "blog/tests/test_x.py": _test_of("blog.x")},
        "blog/x.py",
    ),
    "a testpaths glob over workspace members": (
        {
            "pyproject.toml": "[tool.pytest.ini_options]\ntestpaths = ['packages/*/tests']\n",
            "packages/a/pyproject.toml": "[project]\nname = 'a'\n",
            "packages/a/src/a/x.py": _CODE,
            "packages/a/tests/test_x.py": _test_of("a.x"),
        },
        "packages/a/src/a/x.py",
    ),
    "testpaths in pytest.ini": (
        {
            "pytest.ini": "[pytest]\ntestpaths = checks\n",
            "blog/__init__.py": "",
            "blog/x.py": _CODE,
            "checks/test_x.py": _test_of("blog.x"),
        },
        "blog/x.py",
    ),
    "a test beside an unrelated tests folder": (
        {
            "blog/__init__.py": "",
            "blog/x.py": _CODE,
            "blog/test_x.py": _test_of("blog.x"),
            "tests/test_other.py": "def test_other():\n    pass\n",
        },
        "blog/x.py",
    ),
    "testpaths that match nothing": (
        {
            "pytest.ini": "[pytest]\ntestpaths = gone\n",
            **_IN_PACKAGE,
            "blog/tests/test_x.py": _test_of("blog.x"),
        },
        "blog/x.py",
    ),
}


@pytest.mark.parametrize("case", _CASES)
def test_a_broken_function_fails_its_test(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, case: str
) -> None:
    files, changed = _CASES[case]
    project = _committed(tmp_path, monkeypatch, files)
    monkeypatch.setenv("PYTHONPATH", f"{project}:{project / 'packages/a/src'}")
    _write(project, {changed: _BROKEN})
    result = _affected(project, "--", "-q", "-p", "no:cacheprovider")
    assert "1 test file(s) reach 1 changed file(s)" in result.output
    assert result.exit_code == 1


def test_a_matching_testpaths_leaves_other_tests_out(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    files = {
        "pytest.ini": "[pytest]\ntestpaths = checks\n",
        **_IN_PACKAGE,
        "blog/tests/test_x.py": _test_of("blog.x"),
        "tests/test_x.py": _test_of("blog.x"),
        "checks/test_x.py": _test_of("blog.x"),
        "extra/test_x.py": _test_of("blog.x"),
    }
    project = _committed(tmp_path, monkeypatch, files)
    _write(project, {"blog/x.py": _BROKEN})
    assert _affected(project, "--plan").output.splitlines()[-1] == "pytest checks/test_x.py"
    _write(project, {"codeality-py.toml": 'schema-version = 1\ntest-roots = ["extra"]\n'})
    for args in (
        ("add", "-A"),
        ("-c", "user.name=t", "-c", "user.email=t@e", "commit", "-qm", "c"),
    ):
        subprocess.run(("git", *args), cwd=project, check=True, capture_output=True)
    _write(project, {"blog/x.py": _CODE})
    planned = _affected(project, "--plan").output.splitlines()[-1]
    assert planned == "pytest checks/test_x.py extra/test_x.py"


@pytest.mark.parametrize("option", ["--ignore=vendor", "--ignore vendor", "--ignore-glob='vend*'"])
def test_a_folder_addopts_ignores_is_left_out(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, option: str
) -> None:
    files = {
        "pytest.ini": f"[pytest]\naddopts = -q {option}\n",
        "blog/__init__.py": "",
        "blog/x.py": _CODE,
        "vendor/test_x.py": _test_of("blog.x"),
    }
    project = _committed(tmp_path, monkeypatch, files)
    _write(project, {"blog/x.py": _BROKEN})
    result = _affected(project, "--plan")
    assert result.exit_code == 0
    assert "no test reaches blog/x.py" in result.output
