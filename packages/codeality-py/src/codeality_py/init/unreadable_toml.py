"""Why a TOML file cannot be read."""

import tomllib
from pathlib import Path


def unreadable_toml(path: Path) -> str:
    """Return the parser's message, or an empty string when the file parses."""
    try:
        text = path.read_bytes().decode("utf-8")
        if text.startswith("\ufeff"):
            return "it starts with a byte order mark, which TOML does not allow"
        tomllib.loads(text)
    except (tomllib.TOMLDecodeError, OSError, UnicodeDecodeError) as error:
        return str(error)
    return ""
