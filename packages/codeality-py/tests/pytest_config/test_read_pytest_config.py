"""The configuration file is the one pytest itself would pick."""

from pathlib import Path

import pytest

from codeality_py.pytest_config.read_pytest_config import read_pytest_config

_BODIES = {
    "pytest.toml": "[pytest]\ntestpaths = ['a']\n",
    ".pytest.toml": "[pytest]\ntestpaths = ['b']\n",
    "pytest.ini": "[pytest]\ntestpaths = c\n",
    ".pytest.ini": "[pytest]\ntestpaths = d\n",
    "pyproject.toml": "[tool.pytest]\ntestpaths = ['e']\n",
    "tox.ini": "[pytest]\ntestpaths = f\n",
    "setup.cfg": "[tool:pytest]\ntestpaths = g\n",
}


def test_each_file_wins_over_the_ones_after_it(tmp_path: Path) -> None:
    for name, body in _BODIES.items():
        (tmp_path / name).write_text(body, encoding="utf-8")
    for name, letter in zip(_BODIES, "abcdefg", strict=True):
        settings = read_pytest_config(tmp_path)
        assert (settings.source, settings.testpaths) == (name, (letter,))
        (tmp_path / name).unlink()
    assert read_pytest_config(tmp_path).source == ""


@pytest.mark.parametrize("name", ["pytest.toml", ".pytest.toml", "pytest.ini", ".pytest.ini"])
def test_an_empty_file_of_pytest_s_own_wins(tmp_path: Path, name: str) -> None:
    (tmp_path / name).touch()
    (tmp_path / "pyproject.toml").write_text(_BODIES["pyproject.toml"], encoding="utf-8")
    settings = read_pytest_config(tmp_path)
    assert (settings.source, settings.testpaths) == (name, ())


def test_a_tox_ini_without_a_pytest_section_is_passed_over(tmp_path: Path) -> None:
    (tmp_path / "tox.ini").write_text("[tox]\nenvlist = py313\n", encoding="utf-8")
    (tmp_path / "setup.cfg").write_text(_BODIES["setup.cfg"], encoding="utf-8")
    assert read_pytest_config(tmp_path).source == "setup.cfg"
