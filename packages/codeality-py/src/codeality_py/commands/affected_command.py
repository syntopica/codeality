"""The ``affected`` command: the inner-loop test run."""

import sys
from pathlib import Path

import click

from codeality_py.affected.affected_headline import affected_headline
from codeality_py.affected.affected_outcome import affected_outcome
from codeality_py.affected.affected_pytest_args import affected_pytest_args
from codeality_py.affected.plan_affected import plan_affected
from codeality_py.affected.printable_name import printable_name
from codeality_py.affected.read_changed_files import read_changed_files
from codeality_py.affected.related_tests import related_tests
from codeality_py.affected.relative_posix import relative_posix
from codeality_py.affected.run_pytest import run_pytest
from codeality_py.affected.untested_message import untested_message
from codeality_py.commands.project_option import PROJECT_OPTION
from codeality_py.config.config_error import ConfigError
from codeality_py.config.load_config import load_config
from codeality_py.pytest_config.read_pytest_config import read_pytest_config
from codeality_py.report.exit_code import ExitCode

_NO_TESTS_COLLECTED = 5


@click.command(
    name="affected",
    context_settings={"ignore_unknown_options": True, "allow_extra_args": True},
)
@PROJECT_OPTION
@click.option(
    "--base", default="HEAD", show_default=True, help="Ref the changes are measured from."
)
@click.option(
    "--plan", "plan_only", is_flag=True, help="Print the pytest command without running it."
)
@click.argument("pytest_args", nargs=-1, type=click.UNPROCESSED)
def affected_command(
    project: Path, base: str, plan_only: bool, pytest_args: tuple[str, ...]
) -> None:
    """Run only the tests the changed files reach, then say the full gate has not run.

    Everything after ``--`` goes to pytest. The whole suite runs when a change
    can reach every test without an import: conftest.py, pytest or project
    configuration, a lockfile, an .env file, a deleted module, or a configured
    widen glob. A codeality-py.toml that changed only its [roles] does not.
    """
    try:
        config = load_config(project.resolve())
        changed = read_changed_files(config.project_root, base)
        settings = read_pytest_config(config.project_root)
    except ConfigError as error:
        click.echo(f"configuration error: {error}", err=True)
        sys.exit(ExitCode.CONFIGURATION)
    root = config.project_root
    plan = plan_affected(changed, config.affected, root, base)
    if plan.kind != "full" and plan.ignored:
        names = ", ".join(printable_name(relative_posix(path, root)) for path in plan.ignored)
        click.echo(f"not traced by the import graph: {names}")
    if plan.kind == "none":
        click.echo(f"affected: no Python file changed since {base}; no test run")
        sys.exit(ExitCode.OK)
    tests = related_tests(plan.sources, config, settings) if plan.kind == "related" else ()
    if plan.kind == "related" and not tests:
        click.echo(untested_message(plan.sources, root))
        sys.exit(ExitCode.OK)
    args = affected_pytest_args(tests, pytest_args, settings, root)
    click.echo(affected_headline(plan, base, len(tests)))
    if plan_only:
        click.echo(printable_name(f"pytest {' '.join(args)}"))
        sys.exit(ExitCode.OK)
    code = run_pytest(root, args)
    if code is None:
        click.echo("infrastructure error: pytest is not installed", err=True)
        sys.exit(ExitCode.INFRASTRUCTURE)
    if code == _NO_TESTS_COLLECTED:
        click.echo("affected: pytest ran no test; these changes are untested")
        sys.exit(ExitCode.OK)
    if code != 0:
        sys.exit(ExitCode.FINDINGS)
    click.echo(affected_outcome(len(tests)))
    sys.exit(ExitCode.OK)
