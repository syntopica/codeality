"""The pytest options the test tooling reads."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class PytestSettings:
    """The options of the configuration file pytest itself would pick."""

    # The file the options came from, or empty when pytest has none.
    source: str = ""
    addopts: tuple[str, ...] = ()
    testpaths: tuple[str, ...] = ()
    python_files: tuple[str, ...] = ("test_*.py", "*_test.py")
    pythonpath: tuple[str, ...] = ()
    norecursedirs: tuple[str, ...] = ()
