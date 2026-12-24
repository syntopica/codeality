"""The source roots a project's own pyproject.toml names."""

from pathlib import Path

from codeality_py.affected.relative_posix import relative_posix
from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.config.holds_only_tests import holds_only_tests
from codeality_py.config.holds_python_file import holds_python_file
from codeality_py.config.non_source_directories import NON_SOURCE_DIRECTORIES
from codeality_py.config.pyproject_layout_hints import pyproject_layout_hints


def declared_source_roots(project_root: Path) -> tuple[str, ...]:
    """Return the declared directories that hold Python, relative to the project.

    A pythonpath of "." or of a parent declares nothing the default would not
    find, and one naming the tests only lets them import their own helpers.
    """
    hinted, _ = pyproject_layout_hints(project_root)
    test_roots = discover_test_roots(project_root)
    named = (relative_posix(project_root / root, project_root) for root in hinted)
    return tuple(
        root
        for root in named
        if not set(Path(root).parts) <= {".."}
        and NON_SOURCE_DIRECTORIES.isdisjoint(Path(root).parts)
        and (project_root / root).is_dir()
        and holds_python_file(project_root, root)
        and not (root in test_roots and holds_only_tests(project_root / root))
    )
