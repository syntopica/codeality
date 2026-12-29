"""Build the settings from a mapping of raw option values."""

from collections.abc import Mapping
from typing import Any

from codeality_py.pytest_config.option_words import option_words
from codeality_py.pytest_config.pytest_settings import PytestSettings


def settings_from_options(source: str, options: Mapping[str, Any]) -> PytestSettings:
    """Return the settings for the options one configuration file declares."""
    defaults = PytestSettings()
    return PytestSettings(
        source=source,
        addopts=option_words(options.get("addopts"), f"{source}: addopts"),
        testpaths=option_words(options.get("testpaths"), f"{source}: testpaths"),
        python_files=option_words(options.get("python_files"), f"{source}: python_files")
        or defaults.python_files,
        pythonpath=option_words(options.get("pythonpath"), f"{source}: pythonpath"),
        norecursedirs=option_words(options.get("norecursedirs"), f"{source}: norecursedirs"),
    )
