"""The [tool] tables init adds to a pyproject.toml."""

from pathlib import Path
from typing import Any

import tomlkit

from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.init.coverage_omit import coverage_omit
from codeality_py.init.declares_dependency import declares_dependency
from codeality_py.init.first_party_packages import first_party_packages
from codeality_py.init.read_asset import read_asset
from codeality_py.pytest_config.read_pytest_config import read_pytest_config


def owned_tables(document: dict[str, Any], project_root: Path) -> dict[str, Any]:
    """Return the deptry, pytest and coverage tables that fit this project.

    ``-n auto`` stops pytest from starting without pytest-xdist, so it is only
    added where the project declares the plugin. A pytest configured in
    pytest.ini, tox.ini or setup.cfg gets no table: pytest reads one file.
    """
    tables: dict[str, Any] = tomlkit.parse(read_asset("pyproject-sections.toml"))["tool"]
    packages = first_party_packages(project_root)
    if packages:
        tables["deptry"]["known_first_party"] = list(packages)
    options = tables["pytest"]["ini_options"]
    options["testpaths"] = list(discover_test_roots(project_root))
    omit = coverage_omit(project_root)
    if omit:
        tables["coverage"]["run"]["omit"] = list(omit)
    if not declares_dependency(document, "pytest-xdist"):
        del options["addopts"]
        options["addopts"] = "-ra"
        del tables["deptry"]["per_rule_ignores"]["DEP002"]
    if read_pytest_config(project_root).source not in ("", "pyproject.toml"):
        del tables["pytest"]
    return tables
