"""One line of a .gitignore, ready to match."""

import re
from dataclasses import dataclass

from codeality_py.roles.compile_glob import compile_glob


@dataclass(frozen=True, slots=True)
class GitignoreRule:
    """A pattern that ignores, or with ``!`` re-includes, the paths it matches."""

    negated: bool
    directory_only: bool
    expression: re.Pattern[str]

    @classmethod
    def from_line(cls, line: str) -> "GitignoreRule":
        """Parse one pattern; a slash before its end anchors it to the root."""
        negated = line.startswith("!")
        pattern = line.removeprefix("!").removeprefix("\\")
        body = pattern.rstrip("/")
        anchored = "/" in body
        glob = body.removeprefix("/") if anchored else f"**/{body}"
        return cls(negated, pattern.endswith("/"), compile_glob(glob.replace("[!", "[^")))

    def matches(self, path: str, is_directory: bool) -> bool:
        """Return whether the pattern names exactly this path."""
        if self.directory_only and not is_directory:
            return False
        return self.expression.match(path) is not None
