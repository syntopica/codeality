"""A declared layout adds to the default one; neither hides the other."""

from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli
from codeality_py.config.discover_source_roots import discover_source_roots

_TWO_UNITS = "def one():\n    pass\n\n\ndef two():\n    pass\n"


def _write(root: Path, files: dict[str, str]) -> Path:
    for name, body in files.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body, encoding="utf-8")
    return root


def _pythonpath(*roots: str) -> str:
    return f"[tool.pytest.ini_options]\npythonpath = {list(roots)}\n"


def _wheel(*packages: str) -> str:
    return f"[tool.hatch.build.targets.wheel]\npackages = {list(packages)}\n"


@pytest.mark.parametrize(
    ("files", "roots"),
    [
        (
            {
                "pyproject.toml": _pythonpath("tools"),
                "src/app/x.py": _TWO_UNITS,
                "tools/go.py": "def go():\n    pass\n",
            },
            ("src", "tools"),
        ),
        (
            {
                "pyproject.toml": _wheel("app", "plugins/ext"),
                "app/x.py": _TWO_UNITS,
                "plugins/ext/__init__.py": "",
            },
            ("app", "plugins"),
        ),
        (
            {
                "pyproject.toml": _pythonpath("tools") + _wheel("python/app"),
                "python/app/x.py": _TWO_UNITS,
                "tools/go.py": "def go():\n    pass\n",
            },
            ("tools", "python"),
        ),
    ],
)
def test_a_declaration_does_not_hide_the_product(
    tmp_path: Path, files: dict[str, str], roots: tuple[str, ...]
) -> None:
    project = _write(tmp_path, files)
    assert discover_source_roots(project) == roots
    result = CliRunner().invoke(cli, ["check", "--project", str(project)])
    assert result.exit_code == 1
    assert "BPY001" in result.output


def test_a_src_of_another_language_is_not_a_python_root(tmp_path: Path) -> None:
    """mypy exits 2 on a folder without a Python file."""
    files = {
        "pyproject.toml": _pythonpath("host/src"),
        "src/main.cpp": "",
        "host/src/demo/__init__.py": "",
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("host/src",)


def test_a_declared_folder_without_python_is_not_a_root(tmp_path: Path) -> None:
    files = {
        "pyproject.toml": _pythonpath("data", "src"),
        "data/rows.csv": "",
        "src/app/__init__.py": "",
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("src",)


@pytest.mark.parametrize(
    "declared", [("src/app",), ("src", "src/app"), ("./src",), ("src/",), (".", "..", "src/app")]
)
def test_overlapping_roots_become_the_outer_one(tmp_path: Path, declared: tuple[str, ...]) -> None:
    files = {
        "pyproject.toml": _pythonpath(*declared),
        "src/app/__init__.py": "",
        "src/cli.py": "",
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("src",)


def test_a_helper_pythonpath_does_not_hide_the_modules_at_the_root(tmp_path: Path) -> None:
    files = {
        "pyproject.toml": _pythonpath("tools"),
        "app.py": _TWO_UNITS,
        "tools/go.py": "def go():\n    pass\n",
    }
    project = _write(tmp_path, files)
    assert discover_source_roots(project) == (".",)
    result = CliRunner().invoke(cli, ["check", "--project", str(project)])
    assert "app.py:1:1: BPY001" in result.output


@pytest.mark.parametrize("beside", ["setup.py", "conftest.py", "test_all.py", "made.py"])
def test_a_tool_file_at_the_root_does_not_widen_the_declared_layout(
    tmp_path: Path, beside: str
) -> None:
    files = {
        "pyproject.toml": _wheel("host/src/demo"),
        ".gitignore": "/made.py\n",
        "host/src/demo/__init__.py": "",
        beside: "",
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("host/src",)


@pytest.mark.parametrize("product", ["app/__init__.py", "src/main.cpp"])
def test_a_script_beside_a_package_or_a_src_does_not_widen_either(
    tmp_path: Path, product: str
) -> None:
    files = {
        "pyproject.toml": _pythonpath("host/src"),
        "host/src/demo/__init__.py": "",
        "release.py": "",
        product: "",
    }
    assert "." not in discover_source_roots(_write(tmp_path, files))


_CHECKS = "[tool.pytest.ini_options]\ntestpaths = ['checks']\n"


@pytest.mark.parametrize("extra", ["", "pythonpath = ['checks']\n"])
def test_a_test_package_under_another_name_is_not_source(tmp_path: Path, extra: str) -> None:
    files = {
        "pyproject.toml": _CHECKS + extra,
        "app/__init__.py": "",
        "checks/__init__.py": '"""Tests."""\n',
        "checks/conftest.py": "",
        "checks/test_app.py": "",
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("app",)


@pytest.mark.parametrize(
    "product", [{"checks/rules.py": _TWO_UNITS}, {"checks/__init__.py": _TWO_UNITS}]
)
def test_a_package_with_its_tests_beside_it_stays_source(
    tmp_path: Path, product: dict[str, str]
) -> None:
    files = {
        "pyproject.toml": _CHECKS,
        "checks/__init__.py": "",
        "checks/test_rules.py": "",
        **product,
    }
    assert discover_source_roots(_write(tmp_path, files)) == ("checks",)
