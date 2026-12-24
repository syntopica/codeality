"""Read the recorded baseline, refusing an incompatible one."""

import json
from pathlib import Path

from codeality_py.baseline.baseline_file import BASELINE_SCHEMA_VERSION, BaselineFile
from codeality_py.config.config_error import ConfigError
from codeality_py.config.string_list import string_list


def read_baseline(path: Path) -> BaselineFile:
    """Return the baseline, or an empty one when the file is absent.

    A file of another shape or schema is a configuration error rather than a silent
    reclassification of every finding as new or known.
    """
    if not path.is_file():
        return BaselineFile()
    try:
        document = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ConfigError(f"{path.name} could not be read: {error}") from error
    if not isinstance(document, dict):
        raise ConfigError(f"{path.name} must hold a JSON object")
    version = document.get("schema_version")
    if type(version) is not int or version != BASELINE_SCHEMA_VERSION:
        raise ConfigError(
            f"baseline schema_version must be {BASELINE_SCHEMA_VERSION}, found {version!r}; "
            "run 'codeality-py baseline update' to rewrite it"
        )
    tool_version = document.get("tool_version", "")
    if not isinstance(tool_version, str):
        raise ConfigError(f"{path.name}: tool_version must be a string")
    return BaselineFile(
        entries=frozenset(string_list(document.get("entries", []), f"{path.name}: entries")),
        schema_version=version,
        tool_version=tool_version,
    )
