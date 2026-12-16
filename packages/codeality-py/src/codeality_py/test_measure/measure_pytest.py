"""Run pytest once in the target project and collect its phase timings."""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from codeality_py.affected.repository_discovery_env import repository_discovery_env
from codeality_py.test_audit.audit_report import AuditReport
from codeality_py.test_measure.phase_report import phase_report


def measure_pytest(project: Path) -> tuple[int, AuditReport | None]:
    """Keep pytest diagnostics on stderr so stdout can hold a standalone JSON report."""
    executable = shutil.which("pytest")
    if executable is None:
        raise FileNotFoundError("pytest is not on PATH")
    with TemporaryDirectory() as directory:
        output = Path(directory) / "durations.json"
        plugin = str(Path(__file__).resolve().parent)
        paths = os.pathsep.join(filter(None, (plugin, os.environ.get("PYTHONPATH"))))
        result = subprocess.run(
            [executable, "-p", "pytest_terminal_summary", "--durations=0"],
            cwd=project,
            env={
                **repository_discovery_env(os.environ),
                "PYTHONPATH": paths,
                "CODEALITY_DURATION_FILE": str(output),
            },
            stdout=sys.stderr,
            check=False,
        )
        report = phase_report(json.loads(output.read_text())) if output.is_file() else None
        return result.returncode, report
