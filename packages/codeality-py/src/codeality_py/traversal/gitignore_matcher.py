"""Match paths against the project-root .gitignore.

Only the root .gitignore is read in v1; nested ignore files are not consulted.
"""

from pathlib import Path

from codeality_py.traversal.gitignore_rule import GitignoreRule


class GitignoreMatcher:
    """Decide whether a project-relative path is ignored by git."""

    def __init__(self, patterns: tuple[str, ...]) -> None:
        self._rules = tuple(GitignoreRule.from_line(pattern) for pattern in patterns)

    @classmethod
    def from_project(cls, project_root: Path) -> "GitignoreMatcher":
        """Read the root .gitignore, returning an empty matcher when absent."""
        path = project_root / ".gitignore"
        if not path.is_file():
            return cls(())
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        return cls(
            tuple(line.strip() for line in lines if line.strip() and not line.startswith("#"))
        )

    def is_ignored(self, relative_path: str) -> bool:
        """Return whether git would ignore this file.

        The last matching rule decides for each directory from the root down,
        and nothing inside an ignored directory can be included again.
        """
        parts = relative_path.split("/")
        return any(
            self._decides_ignored("/".join(parts[:depth]), is_directory=depth < len(parts))
            for depth in range(1, len(parts) + 1)
        )

    def _decides_ignored(self, path: str, is_directory: bool) -> bool:
        for rule in reversed(self._rules):
            if rule.matches(path, is_directory):
                return not rule.negated
        return False
