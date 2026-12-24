"""The import graph sees what pytest and Python really load."""

from pathlib import Path

import pytest

from codeality_py.imports.parse_imports import parse_imports


@pytest.mark.parametrize("value", ['"pkg.fixtures"', '["pkg.fixtures"]', '("pkg.fixtures",)'])
def test_pytest_plugins_count_as_imports(tmp_path: Path, value: str) -> None:
    path = tmp_path / "conftest.py"
    path.write_text(f"pytest_plugins = {value}\n", encoding="utf-8")
    assert "pkg.fixtures" in str(parse_imports(path))


def test_a_file_with_a_byte_order_mark_is_parsed(tmp_path: Path) -> None:
    path = tmp_path / "unit.py"
    path.write_text("\ufeffimport pkg.alpha\n", encoding="utf-8")
    assert "pkg.alpha" in str(parse_imports(path))
