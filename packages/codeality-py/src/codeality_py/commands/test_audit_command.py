"""The ``test-audit`` command: how a pytest suite spends its time."""

import sys
from pathlib import Path

import click

from codeality_py.commands.project_option import PROJECT_OPTION
from codeality_py.config.config_error import ConfigError
from codeality_py.config.load_config import load_config
from codeality_py.report.exit_code import ExitCode
from codeality_py.test_audit.render_audit_report import render_audit_report
from codeality_py.test_audit.run_test_audit import run_test_audit


@click.command(name="test-audit")
@PROJECT_OPTION
@click.option("--json", "as_json", is_flag=True, help="Print the report as JSON.")
def test_audit_command(project: Path, as_json: bool) -> None:
    """Report what makes the pytest suite slow or costly to run.

    Findings exit 1; observations never change the exit code.
    """
    try:
        config = load_config(project.resolve())
        report = run_test_audit(config)
    except ConfigError as error:
        click.echo(f"configuration error: {error}", err=True)
        sys.exit(ExitCode.CONFIGURATION)
    click.echo(render_audit_report(report, as_json=as_json))
    sys.exit(ExitCode.FINDINGS if report.findings else ExitCode.OK)
