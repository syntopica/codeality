"""The notice a gate prints once after the tool was upgraded."""

import errno
import json
from pathlib import Path

import pytest

from codeality_py.changes import upgrade_notice as module
from codeality_py.changes.upgrade_notice import PACKAGE, upgrade_notice

CHANGELOG = """# Changelog

## [Unreleased]

- not shipped

## [0.3.0] - 2026-11-01

### Action required

- Rename `a.toml` to `b.toml`.

### Changed

- Faster gate.

## 0.2.6

- Patch note.

## 0.2.0

- Old note.
"""


@pytest.fixture(autouse=True)
def shipped_changelog(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(module, "read_own_changelog", lambda: CHANGELOG)
    monkeypatch.delenv("CI", raising=False)


def stamp(root: Path) -> dict[str, str]:
    data: dict[str, str] = json.loads((root / ".baseline-versions.json").read_text())
    return data


def test_prints_action_required_first_then_the_releases_passed(tmp_path: Path) -> None:
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.2.0"}))
    notice = upgrade_notice(tmp_path, "0.3.0")
    assert notice is not None
    assert notice.index("ACTION REQUIRED") < notice.index("Changes")
    assert "Rename `a.toml` to `b.toml`." in notice
    assert "Faster gate." in notice
    assert "Patch note." in notice
    assert "Old note." not in notice
    assert "not shipped" not in notice


def test_announces_once_then_records(tmp_path: Path) -> None:
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.2.0"}))
    assert upgrade_notice(tmp_path, "0.3.0") is not None
    assert stamp(tmp_path)[PACKAGE] == "0.3.0"
    assert upgrade_notice(tmp_path, "0.3.0") is None


def test_first_run_records_without_a_notice(tmp_path: Path) -> None:
    assert upgrade_notice(tmp_path, "0.3.0") is None
    assert stamp(tmp_path) == {PACKAGE: "0.3.0"}


def test_keeps_entries_of_other_tools(tmp_path: Path) -> None:
    (tmp_path / ".baseline-versions.json").write_text(
        json.dumps({PACKAGE: "0.2.0", "@syntopica/quality-config": "0.16.0"})
    )
    upgrade_notice(tmp_path, "0.3.0")
    assert stamp(tmp_path)["@syntopica/quality-config"] == "0.16.0"


def test_does_not_write_under_ci(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CI", "true")
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.2.0"}))
    assert upgrade_notice(tmp_path, "0.3.0") is not None
    assert stamp(tmp_path)[PACKAGE] == "0.2.0"


def test_never_prints_raw_stamp_text(tmp_path: Path) -> None:
    (tmp_path / ".baseline-versions.json").write_text(
        json.dumps({PACKAGE: "0.2.0\x1b]0;pwned\x07"})
    )
    notice = upgrade_notice(tmp_path, "0.3.0")
    assert notice is not None
    assert "\x1b" not in notice
    assert "0.2.0 -> 0.3.0" in notice


def test_refuses_a_symlinked_stamp(tmp_path: Path) -> None:
    target = tmp_path / "target.json"
    target.write_text(json.dumps({PACKAGE: "0.2.0"}))
    (tmp_path / ".baseline-versions.json").symlink_to(target)
    upgrade_notice(tmp_path, "0.3.0")
    assert json.loads(target.read_text()) == {PACKAGE: "0.2.0"}
    assert (tmp_path / ".baseline-versions.json").is_symlink()


def test_downgrade_is_silent(tmp_path: Path) -> None:
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.3.0"}))
    assert upgrade_notice(tmp_path, "0.2.0") is None


def test_points_at_the_repository_without_a_shipped_changelog(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(module, "read_own_changelog", lambda: None)
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.2.0"}))
    notice = upgrade_notice(tmp_path, "0.3.0")
    assert notice is not None
    assert "no changelog entries shipped" in notice


CONFLICT = b"""{
<<<<<<< HEAD
  "syntopica-codeality-py": "0.2.0",
=======
  "syntopica-codeality-py": "0.2.6",
>>>>>>> topic
  "cargo-baseline": "0.3.0"
}
"""


@pytest.mark.parametrize("content", [CONFLICT, b"", b"[]", b'{"cargo-baseline": 3}', b"\xff{}"])
def test_a_stamp_that_cannot_be_read_is_kept_and_named(tmp_path: Path, content: bytes) -> None:
    path = tmp_path / ".baseline-versions.json"
    path.write_bytes(content)
    warning = upgrade_notice(tmp_path, "0.3.0")
    assert path.read_bytes() == content
    assert warning is not None
    assert ".baseline-versions.json" in warning


def test_a_stamp_that_cannot_be_written_is_one_warning(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    def refuse(**_: object) -> None:
        raise OSError(errno.EROFS, "Read-only file system")

    monkeypatch.setattr("tempfile.mkstemp", refuse)
    (tmp_path / ".baseline-versions.json").write_text(json.dumps({PACKAGE: "0.2.0"}))
    notice = upgrade_notice(tmp_path, "0.3.0")
    assert notice is not None
    assert "Faster gate." in notice
    warning = capsys.readouterr().err
    assert warning == (
        "baseline-changes: .baseline-versions.json not updated: Read-only file system\n"
    )
