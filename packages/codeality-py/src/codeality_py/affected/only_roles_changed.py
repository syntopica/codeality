"""Whether a configuration file differs from the base ref in its role lists only."""

import subprocess
import tomllib
from pathlib import Path

from codeality_py.affected.git_output import git_output


def only_roles_changed(root: Path, name: str, base: str) -> bool:
    """Return whether every key but ``[roles]`` reads as it did at ``base``.

    Role lists decide which structural rules judge a file; no test reads them.
    A file that is new, gone or unreadable counts as changed throughout.
    """
    try:
        before = tomllib.loads(git_output(root, ("show", f"{base}:./{name}")))
        after = tomllib.loads((root / name).read_text(encoding="utf-8"))
    except (subprocess.CalledProcessError, OSError, ValueError):
        return False
    before.pop("roles", None)
    after.pop("roles", None)
    return before == after
