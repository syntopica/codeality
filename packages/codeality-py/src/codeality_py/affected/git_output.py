"""Run git in a directory and return what it prints."""

import os
import subprocess
from pathlib import Path

from codeality_py.affected.repository_discovery_env import repository_discovery_env


def git_output(cwd: Path, args: tuple[str, ...]) -> str:
    """Return stdout of ``git <args>`` run in ``cwd``; raise when git fails.

    git finds the repository from ``cwd``, even inside a hook.
    """
    completed = subprocess.run(
        ("git", *args),
        cwd=cwd,
        env=repository_discovery_env(os.environ),
        capture_output=True,
        text=True,
        check=True,
    )
    return completed.stdout
