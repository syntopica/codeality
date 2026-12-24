"""Refuse a configured source root that is not on disk."""

from pathlib import Path

from codeality_py.config.config_error import ConfigError


def require_existing_roots(project_root: Path, roots: tuple[str, ...]) -> None:
    """Raise when a named root does not exist, as after a folder is renamed.

    Scanning nothing would report zero findings and keep the gate green.
    """
    missing = [root for root in roots if not (project_root / root).exists()]
    if missing:
        raise ConfigError(f"source-roots names a path that does not exist: {', '.join(missing)}")
