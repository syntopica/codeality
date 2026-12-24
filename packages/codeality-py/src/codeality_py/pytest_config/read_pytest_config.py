"""Read the configuration file pytest would pick for a project."""

import tomllib
from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings
from codeality_py.pytest_config.pytest_table import pytest_table
from codeality_py.pytest_config.read_ini_section import read_ini_section
from codeality_py.pytest_config.settings_from_options import settings_from_options


def read_pytest_config(project_root: Path) -> PytestSettings:
    """Return the settings of the first file pytest would use, or empty ones.

    pytest's own order: ``pytest.ini`` (it wins even when empty), then
    ``pyproject.toml`` with a ``[tool.pytest.ini_options]`` or
    ``[tool.pytest]`` table, then ``tox.ini`` and ``setup.cfg``.
    """
    ini = read_ini_section(project_root / "pytest.ini", "pytest")
    if ini is not None:
        return settings_from_options("pytest.ini", ini)
    pyproject = project_root / "pyproject.toml"
    if pyproject.is_file():
        try:
            document = tomllib.loads(pyproject.read_text(encoding="utf-8"))
        except (tomllib.TOMLDecodeError, OSError, UnicodeDecodeError):
            document = {}
        table = pytest_table(document)
        if table is not None:
            return settings_from_options("pyproject.toml", table)
    for name, section in (("tox.ini", "pytest"), ("setup.cfg", "tool:pytest")):
        found = read_ini_section(project_root / name, section)
        if found is not None:
            return settings_from_options(name, found)
    return PytestSettings()
