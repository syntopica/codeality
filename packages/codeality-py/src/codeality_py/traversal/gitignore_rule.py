"""One line of a .gitignore, ready to match."""

import re
from dataclasses import dataclass

from codeality_py.roles.compile_glob import compile_glob

_MATCHES_NOTHING = re.compile(r"(?!)")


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
        try:
            expression = compile_glob(glob.replace("[!", "[^"))
        except ValueError:
            # Git reads a pattern with a broken bracket and matches nothing by it.
            expression = _MATCHES_NOTHING
        return cls(negated, pattern.endswith("/"), expression)

    def matches(self, path: str, is_directory: bool) -> bool:
        """Return whether the pattern names exactly this path."""
        if self.directory_only and not is_directory:
            return False
        return self.expression.match(path) is not None
