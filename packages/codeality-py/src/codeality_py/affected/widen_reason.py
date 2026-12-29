"""Why a set of changes needs the whole suite."""

from fnmatch import fnmatchcase
from pathlib import Path

from codeality_py.affected.affected_config import AffectedConfig
from codeality_py.affected.changed_file import ChangedFile
from codeality_py.affected.only_roles_changed import only_roles_changed
from codeality_py.affected.printable_name import printable_name
from codeality_py.affected.relative_posix import relative_posix
from codeality_py.affected.widen_file_names import WIDEN_FILE_NAMES
from codeality_py.roles.matches_glob import matches_glob


def widen_reason(
    changed: tuple[ChangedFile, ...], config: AffectedConfig, root: Path, base: str
) -> str:
    """Return the first reason related tests do not suffice, or an empty string.

    Three reasons: a file every test may depend on without importing it, a
    configured widen glob, or a deleted module whose importers the graph no
    longer shows. The name rule applies inside the project only: a sibling
    project's ``pyproject.toml`` is not this suite's configuration.
    """
    for file in changed:
        local = relative_posix(file.path, root)
        shown = printable_name(local)
        inside = not local.startswith("..")
        if (
            inside
            and any(fnmatchcase(file.path.name, name) for name in WIDEN_FILE_NAMES)
            and not (
                file.path.name == "codeality-py.toml" and only_roles_changed(root, local, base)
            )
        ):
            return f"{shown} can reach every test"
        if any(matches_glob(local, pattern) for pattern in config.widen):
            return f"{shown} matches a widen glob"
        if file.deleted and file.path.suffix == ".py":
            return f"{shown} was deleted, so its importers are no longer traceable"
    return ""
