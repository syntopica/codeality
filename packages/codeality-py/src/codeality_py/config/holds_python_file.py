"""Whether the check would find a Python file under a directory."""

from pathlib import Path

from codeality_py.traversal.gitignore_matcher import GitignoreMatcher
from codeality_py.traversal.walk_root import walk_root


def holds_python_file(project_root: Path, root: str) -> bool:
    """Return whether ``root`` has a Python file git does not ignore."""
    matcher = GitignoreMatcher.from_project(project_root)
    return bool(walk_root(project_root / root, project_root, matcher))
