"""The notice a gate prints once after the tool was upgraded."""

import os
from pathlib import Path

import click

from codeality_py.changes.format_upgrade_notice import format_upgrade_notice
from codeality_py.changes.parse_changelog import parse_changelog
from codeality_py.changes.parse_version import parse_version
from codeality_py.changes.read_own_changelog import read_own_changelog
from codeality_py.changes.read_version_stamp import read_version_stamp
from codeality_py.changes.version_stamp_path import version_stamp_path
from codeality_py.changes.write_version_stamp import write_version_stamp

PACKAGE = "syntopica-codeality-py"
_LINK = "https://github.com/syntopica/codeality/blob/main/packages/codeality-py/CHANGELOG.md"


def upgrade_notice(project_root: Path, installed: str) -> str | None:
    """Compare the installed version with the recorded one and record it.

    Returns the changelog sections in between, `### Action required` first, or
    None when nothing was upgraded. Under `CI` nothing is written, so a pipeline
    cannot swallow a notice a person has not seen. A stamp that cannot be read is
    never replaced: the notice is then a warning that names the file. One that
    cannot be written is a line on stderr, and the gate goes on.
    """
    path = version_stamp_path(project_root)
    stamp = read_version_stamp(path)
    if stamp is None:
        return (
            f"baseline-changes: {path.name} is not a JSON object of versions, so it was left "
            "as it is and no upgrade notes can be shown. Repair it (git conflict markers are "
            "the usual cause) and run the gate again."
        )
    recorded = stamp.get(PACKAGE)
    if not os.environ.get("CI") and recorded != installed:
        try:
            write_version_stamp(path, stamp, PACKAGE, installed)
        except OSError as error:
            # A read-only checkout. The notes are a courtesy, the checks are not.
            click.echo(
                f"baseline-changes: {path.name} not updated: {error.strerror or error}", err=True
            )
    old, new = parse_version(recorded or ""), parse_version(installed)
    if old is None or new is None or new <= old:
        return None
    changelog = read_own_changelog()
    sections = [
        section for section in parse_changelog(changelog or "") if old < section.version <= new
    ]
    sections.sort(key=lambda section: section.version, reverse=True)
    # Print the parsed numbers, never the recorded text: a committed stamp is untrusted
    # input and could carry terminal escape sequences.
    return format_upgrade_notice(
        PACKAGE, ".".join(map(str, old)), ".".join(map(str, new)), sections, _LINK
    )
