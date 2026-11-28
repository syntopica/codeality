"""Every file that differs from a base ref in the working tree."""

import subprocess
from pathlib import Path

from codeality_py.affected.changed_file import ChangedFile
from codeality_py.affected.git_output import git_output
from codeality_py.config.config_error import ConfigError


def read_changed_files(root: Path, base: str) -> tuple[ChangedFile, ...]:
    """Return the files committed since ``base``, staged, unstaged and untracked.

    Renames count as a deletion plus an addition, so both sides are seen.
    """
    try:
        top = Path(git_output(root, ("rev-parse", "--show-toplevel")).strip())
    except (subprocess.CalledProcessError, OSError) as error:
        raise ConfigError(f"{root} is not inside a git repository") from error
    try:
        diff = git_output(top, ("diff", "--name-status", "--no-renames", "-z", base, "--"))
    except subprocess.CalledProcessError as error:
        raise ConfigError(f"git cannot diff against {base}") from error
    fields = [field for field in diff.split("\0") if field]
    changed = [
        ChangedFile(top / fields[index + 1], fields[index] == "D")
        for index in range(0, len(fields) - 1, 2)
    ]
    untracked = git_output(top, ("ls-files", "--others", "--exclude-standard", "-z"))
    changed.extend(ChangedFile(top / path, False) for path in untracked.split("\0") if path)
    return tuple(changed)
