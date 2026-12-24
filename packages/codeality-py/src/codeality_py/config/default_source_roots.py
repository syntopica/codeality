"""The source roots a project has when nothing else is declared."""

from pathlib import Path

from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.config.holds_only_tests import holds_only_tests
from codeality_py.config.holds_python_file import holds_python_file
from codeality_py.config.holds_root_modules import holds_root_modules
from codeality_py.config.non_source_directories import NON_SOURCE_DIRECTORIES


def default_source_roots(project_root: Path) -> tuple[str, ...]:
    """Return ``src`` when it holds Python, else the packages at the project root.

    A ``src`` of C++ or JavaScript says nothing about where the Python is, and
    mypy fails on a folder without a Python file. Modules at the root are the
    product only in a project with neither: beside a ``src`` or a package they
    are scripts.
    """
    has_src = (project_root / "src").is_dir()
    if has_src and holds_python_file(project_root, "src"):
        return ("src",)
    test_roots = discover_test_roots(project_root)
    packages = tuple(
        sorted(
            entry.name
            for entry in project_root.iterdir()
            if entry.is_dir()
            and entry.name not in NON_SOURCE_DIRECTORIES
            and (entry / "__init__.py").is_file()
            and not (entry.name in test_roots and holds_only_tests(entry))
        )
    )
    if packages or has_src or not holds_root_modules(project_root):
        return packages
    return (".",)
