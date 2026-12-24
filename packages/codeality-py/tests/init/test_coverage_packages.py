"""init never narrows coverage to less than the source roots hold."""

import tomllib
from pathlib import Path

import pytest

from codeality_py.init.plan_init import plan_init


def _planned(root: Path, files: tuple[str, ...]) -> tuple[dict, list[str]]:
    """Return the codeality-py.toml init plans, and deptry's first-party names."""
    for name in files:
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.touch()
    (root / "pyproject.toml").write_text('[project]\nname = "demo"\n', encoding="utf-8")
    contents = {item.path.name: item.content for item in plan_init(root, "lib", with_ci=False)}
    deptry = tomllib.loads(contents["pyproject.toml"])["tool"]["deptry"]
    return tomllib.loads(contents["codeality-py.toml"]), deptry["known_first_party"]


def test_a_tests_package_beside_modules_is_not_the_product(tmp_path: Path) -> None:
    files = ("app.py", "db.py", "tests/__init__.py", "tests/test_a.py", "docs/__init__.py")
    config, first_party = _planned(tmp_path, files)
    assert config["source-roots"] == ["."]
    assert "import-package" not in config
    assert not {"tests", "docs"} & set(first_party)


@pytest.mark.parametrize("outside", ["src/ns/sub/y.py", "src/cli.py"])
def test_a_source_file_outside_the_packages_leaves_the_key_out(
    tmp_path: Path, outside: str
) -> None:
    config, first_party = _planned(tmp_path, ("src/app/__init__.py", outside))
    assert "import-package" not in config
    assert first_party == ["app"]


def test_regular_packages_keep_their_import_package(tmp_path: Path) -> None:
    files = ("src/app/__init__.py", "src/app/sub/x.py", "src/tests/__init__.py", "src/tests/a.py")
    assert _planned(tmp_path, files)[0]["import-package"] == "app"


def test_a_package_named_scripts_under_src_is_the_product(tmp_path: Path) -> None:
    config, first_party = _planned(tmp_path, ("src/scripts/__init__.py",))
    assert config["import-package"] == "scripts"
    assert first_party == ["scripts"]


@pytest.mark.parametrize("config", ["", "[pytest]\ntestpaths = checks\n"])
def test_a_test_package_under_another_name_is_not_measured(tmp_path: Path, config: str) -> None:
    (tmp_path / "pytest.ini").write_text(config, encoding="utf-8")
    files = ("app/__init__.py", "app/x.py", "checks/__init__.py", "checks/test_a.py")
    config_file, first_party = _planned(tmp_path, files)
    assert config_file["import-package"] == "app"
    assert first_party == ["app"]
