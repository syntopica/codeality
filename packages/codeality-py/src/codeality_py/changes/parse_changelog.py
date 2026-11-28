"""Split a changelog into its released sections."""

import re

from codeality_py.changes.release_section import ReleaseSection

_VERSION_HEADING = re.compile(r"^## \[?(\d+)\.(\d+)\.(\d+)\]?")


def parse_changelog(text: str) -> list[ReleaseSection]:
    """Return every versioned section; `Unreleased` and unversioned headings are dropped."""
    sections: list[tuple[tuple[int, int, int], str, list[str]]] = []
    current: list[str] | None = None
    for line in text.splitlines():
        if line.startswith("## "):
            match = _VERSION_HEADING.match(line)
            current = [] if match else None
            if match and current is not None:
                version = (int(match[1]), int(match[2]), int(match[3]))
                sections.append((version, ".".join(match.groups()), current))
        elif current is not None:
            current.append(line)
    return [ReleaseSection(v, label, "\n".join(lines).strip()) for v, label, lines in sections]
