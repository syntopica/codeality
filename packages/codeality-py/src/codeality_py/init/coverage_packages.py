"""The packages whose coverage is the coverage of the whole project."""

from pathlib import Path

from codeality_py.config.discover_source_roots import discover_source_roots
from codeality_py.init.first_party_packages import first_party_packages
from codeality_py.init.is_test_directory import is_test_directory
from codeality_py.traversal.gitignore_matcher import GitignoreMatcher
from codeality_py.traversal.walk_root import walk_root


def coverage_packages(project_root: Path) -> tuple[str, ...]:
    """Return the first-party packages, or none when source files lie outside them.

    ``import-package`` narrows what the gate measures, so a module or a
    namespace package beside the named ones would stay untested unseen. Without
    the key the gate measures every source root.
    """
    matcher = GitignoreMatcher.from_project(project_root)
    for root in discover_source_roots(project_root):
        base = project_root / root
        if (base / "__init__.py").is_file():
            continue
        for path in walk_root(base, project_root, matcher):
            top = path.relative_to(base).parts[0]
            if not is_test_directory(base / top) and not (base / top / "__init__.py").is_file():
                return ()
    return first_party_packages(project_root)
