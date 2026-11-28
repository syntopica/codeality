"""The pytest argument vector of an inner-loop run."""

from pathlib import Path

from codeality_py.affected.relative_posix import relative_posix
from codeality_py.pytest_config.pytest_settings import PytestSettings


def affected_pytest_args(
    tests: tuple[Path, ...], passthrough: tuple[str, ...], settings: PytestSettings, root: Path
) -> tuple[str, ...]:
    """Return the arguments; an empty ``tests`` means the whole suite.

    A project that collects coverage in ``addopts`` would fail its coverage
    threshold on a subset of the suite and pay the tracing cost on every run,
    so the inner loop turns it off. The gate collects coverage itself.
    """
    skip_coverage = any(option.startswith("--cov") for option in settings.addopts)
    switch = ("--no-cov",) if skip_coverage and "--no-cov" not in passthrough else ()
    return (*(relative_posix(test, root) for test in tests), *switch, *passthrough)
