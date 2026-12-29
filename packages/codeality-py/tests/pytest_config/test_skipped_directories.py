"""test-audit and affected skip the folders pytest skips."""

from pathlib import Path

import pytest

from codeality_py.config.load_config import load_config
from codeality_py.imports.collected_tests import collected_tests
from codeality_py.pytest_config.read_pytest_config import read_pytest_config
from codeality_py.test_audit.missing_testpaths import missing_testpaths


@pytest.mark.parametrize(
    "setting",
    [
        "norecursedirs = data/raw",
        "addopts = --ignore=data",
        "addopts = --ignore data",
        "addopts = --ignore-glob=data/*",
        "norecursedirs = raw",
    ],
)
def test_a_skipped_folder_is_not_walked(tmp_path: Path, setting: str) -> None:
    for number in range(120):
        (tmp_path / "data" / "raw" / f"d{number}").mkdir(parents=True)
    (tmp_path / "pytest.ini").write_text(f"[pytest]\n{setting}\n", encoding="utf-8")
    (tmp_path / "data" / "raw" / "test_no.py").write_text("", encoding="utf-8")
    settings = read_pytest_config(tmp_path)

    assert collected_tests(load_config(tmp_path), settings) == ()
    assert missing_testpaths(tmp_path.resolve(), settings) == ()
