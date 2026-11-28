"""The sources a configured map adds for the changed files."""

from pathlib import Path

from codeality_py.affected.affected_config import AffectedConfig
from codeality_py.affected.relative_posix import relative_posix
from codeality_py.roles.matches_glob import matches_glob


def mapped_sources(
    changed: tuple[Path, ...], config: AffectedConfig, root: Path
) -> tuple[Path, ...]:
    """Return the ``to`` files of every entry a changed file matches.

    A directory stands for every Python file under it.
    """
    found: list[Path] = []
    for entry in config.map:
        if not any(matches_glob(relative_posix(path, root), entry.when) for path in changed):
            continue
        for target in entry.to:
            resolved = root / target
            found.extend(sorted(resolved.rglob("*.py")) if resolved.is_dir() else [resolved])
    return tuple(found)
