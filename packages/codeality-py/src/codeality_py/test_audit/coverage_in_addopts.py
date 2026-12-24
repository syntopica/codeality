"""Finding: coverage is collected on every pytest run."""

from codeality_py.pytest_config.coverage_options import coverage_options
from codeality_py.pytest_config.pytest_settings import PytestSettings
from codeality_py.test_audit.audit_finding import AuditFinding


def coverage_in_addopts(settings: PytestSettings) -> tuple[AuditFinding, ...]:
    """Return a finding when ``addopts`` turns coverage on for every run.

    The gate's pytest stage passes ``--cov`` itself, so the option in ``addopts``
    only adds the tracing cost to the runs that do not want it: a single test,
    ``affected``, an editor run.
    """
    options = coverage_options(settings)
    if not options:
        return ()
    return (
        AuditFinding(
            rule="coverage-in-addopts",
            message=(
                "addopts collects coverage on every pytest run; "
                "the gate already passes --cov for its own run"
            ),
            evidence=(f"{settings.source}: addopts has {', '.join(options)}",),
        ),
    )
