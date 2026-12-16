"""Run pytest in a project with the terminal attached."""

import os
import shutil
import subprocess
from pathlib import Path

from codeality_py.affected.repository_discovery_env import repository_discovery_env


def run_pytest(project_root: Path, args: tuple[str, ...]) -> int | None:
    """Return pytest's exit code; ``None`` when pytest is not installed."""
    executable = shutil.which("pytest")
    if executable is None:
        return None
    return subprocess.run(
        (executable, *args),
        cwd=project_root,
        env=repository_discovery_env(os.environ),
        check=False,
    ).returncode
