"""Run pytest in a project with the terminal attached."""

import shutil
import subprocess
from pathlib import Path


def run_pytest(project_root: Path, args: tuple[str, ...]) -> int | None:
    """Return pytest's exit code; ``None`` when pytest is not installed."""
    executable = shutil.which("pytest")
    if executable is None:
        return None
    return subprocess.run((executable, *args), cwd=project_root, check=False).returncode
