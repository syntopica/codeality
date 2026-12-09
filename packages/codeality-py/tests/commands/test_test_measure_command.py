"""Exercise the installed CLI and a real pytest process in a small project."""

import json
import os
import subprocess
import sys
from pathlib import Path


def test_measure_runs_once_and_preserves_a_failure(tmp_path: Path) -> None:
    (tmp_path / "test_sample.py").write_text(
        "from pathlib import Path\n"
        "def test_failed():\n"
        "    Path('calls').open('a').write('x')\n"
        "    assert False\n"
    )
    scripts = Path(sys.executable).parent
    result = subprocess.run(
        [str(scripts / "codeality-py"), "test-measure", "--project", str(tmp_path), "--json"],
        capture_output=True,
        text=True,
        check=False,
        env={**os.environ, "PATH": os.pathsep.join((str(scripts), os.environ["PATH"]))},
    )
    assert result.returncode == 1
    assert (tmp_path / "calls").read_text() == "x"
    assert "1 failed" in result.stderr
    report = json.loads(result.stdout)
    assert "test_sample.py::test_failed" in report["observations"][1]["evidence"][0]
