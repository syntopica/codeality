"""Read the ``[[overrides]]`` array of tables."""

from typing import Any

from codeality_py.config.config_error import ConfigError
from codeality_py.config.glob_list import glob_list
from codeality_py.config.override import Override
from codeality_py.config.parse_rule_codes import parse_rule_codes
from codeality_py.config.reject_unknown_keys import reject_unknown_keys

_KEYS = {"paths", "disable", "reason"}


def parse_overrides(entries: Any) -> tuple[Override, ...]:
    """Return validated overrides; a broad path requires a stated reason."""
    if not isinstance(entries, list):
        raise ConfigError("[[overrides]] must be an array of tables")
    overrides: list[Override] = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ConfigError("each [[overrides]] entry must be a table")
        reject_unknown_keys(entry, _KEYS, "[[overrides]]")
        paths = glob_list(entry.get("paths", []), "[[overrides]] paths")
        reason = entry.get("reason", "")
        if not isinstance(reason, str):
            raise ConfigError(f"[[overrides]] reason must be a string, found {reason!r}")
        reason = reason.strip()
        if any("**" in path for path in paths) and not reason:
            raise ConfigError("a [[overrides]] entry matching ** requires a reason")
        overrides.append(
            Override(
                paths=paths,
                disable=parse_rule_codes(entry.get("disable", [])),
                reason=reason,
            )
        )
    return tuple(overrides)
