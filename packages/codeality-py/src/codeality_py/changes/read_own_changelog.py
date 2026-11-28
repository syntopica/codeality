"""Read the changelog shipped inside the installed package."""

from importlib.resources import files


def read_own_changelog() -> str | None:
    """Return CHANGELOG.md from the wheel, or None for a source checkout without it."""
    try:
        return files("codeality_py").joinpath("CHANGELOG.md").read_text(encoding="utf-8")
    except (FileNotFoundError, OSError):
        return None
