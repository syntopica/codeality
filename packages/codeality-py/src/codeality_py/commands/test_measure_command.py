"""Measure the cost of one pytest run."""

from pathlib import Path

import click

from codeality_py.commands.project_option import PROJECT_OPTION
from codeality_py.report.exit_code import ExitCode
from codeality_py.test_audit.render_audit_report import render_audit_report
from codeality_py.test_measure.measure_pytest import measure_pytest


@click.command(name="test-measure")
@PROJECT_OPTION
@click.option("--json", "as_json", is_flag=True, help="Print the report as JSON.")
def test_measure_command(project: Path, as_json: bool) -> None:
    """Run pytest once and report setup share and the ten slowest tests."""
    try:
        code, report = measure_pytest(project.resolve())
    except OSError as error:
        click.echo(f"infrastructure error: {error}", err=True)
        raise SystemExit(ExitCode.INFRASTRUCTURE) from error
    if report is None:
        click.echo("pytest did not produce duration data", err=True)
        raise SystemExit(code or ExitCode.INFRASTRUCTURE)
    click.echo(render_audit_report(report, as_json=as_json))
    raise SystemExit(code or (ExitCode.FINDINGS if report.findings else ExitCode.OK))
