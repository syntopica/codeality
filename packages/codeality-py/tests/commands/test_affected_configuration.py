"""A codeality-py.toml widens affected only by a key that reaches the tests."""

import subprocess
from pathlib import Path

import pytest
from click.testing import CliRunner

from codeality_py.cli import cli

_CONFIG = 'schema-version = 1\n\n[roles]\ndata = ["src/blog/a.py"]\n'


@pytest.mark.parametrize(
    ("after", "widens"),
    [
        (_CONFIG.replace('a.py"', 'a.py", "src/blog/b.py"'), False),
        (_CONFIG + "\n[limits]\nmax-file-lines = 200\n", True),
    ],
    ids=["a role list", "another key"],
)
def test_the_suite_runs_only_for_a_key_that_reaches_it(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, after: str, widens: bool
) -> None:
    for variable in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"):
        monkeypatch.delenv(variable, raising=False)
    config = tmp_path / "codeality-py.toml"
    config.write_text(_CONFIG, encoding="utf-8")
    identity = ("-c", "user.name=t", "-c", "user.email=t@example.com")
    for args in (("init", "-q"), ("add", "-A"), ("commit", "-q", "-m", "init")):
        subprocess.run(("git", *identity, *args), cwd=tmp_path, check=True, capture_output=True)
    config.write_text(after, encoding="utf-8")

    result = CliRunner().invoke(cli, ["affected", "--plan", "--project", str(tmp_path)])

    assert result.exit_code == 0, result.output
    assert ("codeality-py.toml can reach every test" in result.output) is widens
