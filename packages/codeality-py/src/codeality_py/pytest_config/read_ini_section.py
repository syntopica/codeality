"""Read one section of an ini-style pytest configuration file."""

import configparser
from pathlib import Path


def read_ini_section(path: Path, section: str) -> dict[str, str] | None:
    """Return the section's options, or None when the file or section is absent."""
    if not path.is_file():
        return None
    parser = configparser.ConfigParser(interpolation=None)
    try:
        parser.read_string(path.read_text(encoding="utf-8"))
    except (configparser.Error, OSError, UnicodeDecodeError):
        return None
    return dict(parser[section]) if parser.has_section(section) else None
