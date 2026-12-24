"""Whether a project keeps product modules at its root."""

from pathlib import Path

from codeality_py.config.root_tool_modules import ROOT_TOOL_MODULES
from codeality_py.roles.matches_any_pattern import matches_any_pattern
from codeality_py.roles.test_file_patterns import TEST_FILE_PATTERNS
from codeality_py.traversal.gitignore_matcher import GitignoreMatcher


def holds_root_modules(project_root: Path) -> bool:
    """Return whether a module at the root is not a test, a tool's file or ignored."""
    matcher = GitignoreMatcher.from_project(project_root)
    return any(
        path.name not in ROOT_TOOL_MODULES
        and not matches_any_pattern(path.name, TEST_FILE_PATTERNS)
        and not matcher.is_ignored(path.name)
        for path in project_root.glob("*.py")
    )
