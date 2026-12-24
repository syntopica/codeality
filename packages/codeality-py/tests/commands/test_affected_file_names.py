"""affected reads and prints git file names that are not UTF-8."""

import os
import subprocess
import sys
from pathlib import Path

import pytest


def _run(*command: str, cwd: Path, env: dict[str, str]) -> "subprocess.CompletedProcess[bytes]":
    return subprocess.run(command, cwd=cwd, env=env, capture_output=True, check=False)


@pytest.mark.skipif(sys.platform != "linux", reason="other file systems refuse the name")
@pytest.mark.parametrize(
    ("name", "expected"),
    [
        (b"src/caf\xe9.txt", rb"not traced by the import graph: src/caf\xe9.txt"),
        (b"src/caf\xe9.py", rb"no test reaches src/caf\xe9.py"),
        (b"tests/test_caf\xe9.py", rb"pytest tests/test_caf\xe9.py"),
        (b".env.caf\xe9", rb".env.caf\xe9 can reach every test"),
        ("src/café.txt".encode(), "import graph: src/café.txt".encode()),
    ],
)
def test_the_name_is_printed_in_escaped_form(tmp_path: Path, name: bytes, expected: bytes) -> None:
    """Run as a process: only a real UTF-8 stream refuses the raw name."""
    env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    env["PYTHONIOENCODING"] = "utf-8"
    identity = ("-c", "user.name=t", "-c", "user.email=t@example.com")
    _run("git", "init", "-q", cwd=tmp_path, env=env)
    _run("git", *identity, "commit", "-qm", "init", "--allow-empty", cwd=tmp_path, env=env)
    path = tmp_path / os.fsdecode(name)
    path.parent.mkdir(exist_ok=True)
    path.touch()
    script = "from codeality_py.cli import cli; cli()"
    result = _run(sys.executable, "-c", script, "affected", "--plan", cwd=tmp_path, env=env)
    assert result.returncode == 0, result.stderr
    assert expected in result.stdout
