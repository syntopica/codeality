"""Record every current finding as accepted debt."""

import sys
from importlib.metadata import version
from pathlib import Path

import click

from codeality_py.baseline.baseline_file import BASELINE_FILENAME, BaselineFile
from codeality_py.baseline.write_baseline import write_baseline
from codeality_py.commands.checked_project import checked_project
from codeality_py.commands.project_option import PROJECT_OPTION
from codeality_py.model.rule_code import RuleCode
from codeality_py.report.exit_code import ExitCode


@click.command(name="update")
@PROJECT_OPTION
def baseline_update_command(project: Path) -> None:
    """Write the baseline. This and nothing else records debt.

    A file that does not parse is refused: its findings are unknown, and
    accepting the error would hide every later one in that file.
    """
    root, result = checked_project(project)
    unparsed = [
        finding.location.path for finding in result.findings if finding.code is RuleCode.BPY000
    ]
    if unparsed:
        click.echo(
            f"nothing recorded: fix the parse error in {', '.join(unparsed)} first", err=True
        )
        sys.exit(ExitCode.FINDINGS)
    recorded = BaselineFile(
        entries=frozenset(finding.fingerprint for finding in result.findings),
        tool_version=version("syntopica-codeality-py"),
    )
    write_baseline(root / BASELINE_FILENAME, recorded)
    click.echo(f"recorded {len(recorded.entries)} findings as baseline debt")
