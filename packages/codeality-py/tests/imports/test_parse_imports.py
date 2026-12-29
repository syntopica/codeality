"""The import graph sees what pytest and Python really load."""

from pathlib import Path

import pytest

from codeality_py.imports.build_import_graph import build_import_graph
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


@pytest.mark.parametrize(
    ("importer", "source", "target"),
    [
        ("src/p/q/load.py", 'importlib.import_module("..x", __package__)', "src/p/x.py"),
        ("src/p/q/load.py", 'importlib.import_module(".y", "p")', "src/p/y.py"),
        ("src/p/q/load.py", 'import_module(name="..y", package="p.q")', "src/p/y.py"),
        ("tests/test_a.py", 'a = pytest.importorskip("a")', "src/a.py"),
    ],
)
def test_a_literal_dynamic_import_reaches_its_file(
    tmp_path: Path, importer: str, source: str, target: str
) -> None:
    for name, content in ((importer, source), (target, "")):
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text(content, encoding="utf-8")
    graph = build_import_graph((tmp_path / importer,), (tmp_path, tmp_path / "src"), tmp_path)
    assert tmp_path / target in graph[tmp_path / importer]


def test_a_computed_module_name_is_not_traced(tmp_path: Path) -> None:
    path = tmp_path / "unit.py"
    path.write_text("importlib.import_module(name)\n", encoding="utf-8")
    assert parse_imports(path) == ()
