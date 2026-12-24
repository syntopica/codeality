"""The ``addopts`` that turn coverage on."""

from codeality_py.pytest_config.pytest_settings import PytestSettings


def coverage_options(settings: PytestSettings) -> tuple[str, ...]:
    """Return ``--cov`` and ``--cov=<source>``; ``--cov-report`` alone measures nothing."""
    return tuple(
        option for option in settings.addopts if option == "--cov" or option.startswith("--cov=")
    )
