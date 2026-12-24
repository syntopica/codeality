"""The matcher answers what ``git check-ignore`` answers."""

import subprocess
from pathlib import Path

import pytest

from codeality_py.traversal.gitignore_matcher import GitignoreMatcher

_FILES = (
    "src/app/unit.py",
    "src/data/load.py",
    "src/app/data/load.py",
    "data/load.py",
    "scripts/run.py",
    "src/run.py",
    "src/build",
    "a.py",
    "src/keep.py",
)


@pytest.mark.parametrize(
    "patterns",
    [
        "/*\n!/src",
        "/src/data/",
        "data/",
        "src/*.py",
        "*.py\n!keep.py",
        "/src/\n!/src/keep.py",
        "build/",
        "src/**/load.py",
        "**/data",
        "[!a].py\n# comment\n",
        "scripts",
        "!a.py\n*.py",
    ],
)
def test_agrees_with_git(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, patterns: str) -> None:
    for variable in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"):
        monkeypatch.delenv(variable, raising=False)
    subprocess.run(("git", "init", "-q"), cwd=tmp_path, check=True)
    (tmp_path / ".gitignore").write_text(patterns, encoding="utf-8")
    for name in _FILES:
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).touch()
    answer = subprocess.run(
        ("git", "-c", "core.excludesFile=/dev/null", "check-ignore", *_FILES),
        cwd=tmp_path,
        check=False,
        capture_output=True,
        text=True,
    )
    matcher = GitignoreMatcher.from_project(tmp_path)
    assert [name for name in _FILES if matcher.is_ignored(name)] == answer.stdout.split()


@pytest.mark.parametrize("pattern", ["src[", "src/[z-a]"])
def test_a_broken_bracket_ignores_nothing(pattern: str) -> None:
    """Git reads such a line without complaint; the check may not crash on it."""
    assert not GitignoreMatcher((pattern,)).is_ignored("src/a.py")
