"""check reports files whose names are not UTF-8."""

import os
import subprocess
import sys
from pathlib import Path

import pytest


@pytest.mark.skipif(sys.platform != "linux", reason="other file systems refuse the name")
@pytest.mark.parametrize(
    ("arguments", "expected"),
    [
        (("check",), rb"src/caf\xe9.py:1:1: BPY001"),
        (("check", "--format", "json"), rb"src/caf\\xe9.py"),
        (("baseline", "check"), rb"src/caf\xe9.py:1: BPY001"),
    ],
)
def test_a_finding_names_the_file_in_escaped_form(
    tmp_path: Path, arguments: tuple[str, ...], expected: bytes
) -> None:
    """Run as a process: only a real UTF-8 stream refuses the raw name."""
    (tmp_path / "src").mkdir()
    body = "def one():\n    pass\n\n\ndef two():\n    pass\n"
    (tmp_path / "src" / os.fsdecode(b"caf\xe9.py")).write_text(body, encoding="utf-8")
    script = "from codeality_py.cli import cli; cli()"
    result = subprocess.run(
        (sys.executable, "-c", script, *arguments),
        cwd=tmp_path,
        env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        capture_output=True,
        check=False,
    )
    assert result.returncode == 1, result.stderr
    assert expected in result.stdout, result.stderr
