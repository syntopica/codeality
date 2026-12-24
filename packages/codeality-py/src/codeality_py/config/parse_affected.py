"""Read the ``[affected]`` table."""

from typing import Any

from codeality_py.affected.affected_config import AffectedConfig
from codeality_py.affected.affected_map_entry import AffectedMapEntry
from codeality_py.config.config_error import ConfigError
from codeality_py.config.glob_list import glob_list
from codeality_py.config.reject_unknown_keys import reject_unknown_keys
from codeality_py.config.string_list import string_list

_KEYS = {"widen", "map"}
_ENTRY_KEYS = {"when", "to"}


def parse_affected(table: Any) -> AffectedConfig:
    """Return the validated table; a typo never falls back to an empty one."""
    reject_unknown_keys(table, _KEYS, "[affected]")
    entries = table.get("map", [])
    if not isinstance(entries, list) or not all(isinstance(entry, dict) for entry in entries):
        raise ConfigError("[[affected.map]] entries must be tables")
    for entry in entries:
        reject_unknown_keys(entry, _ENTRY_KEYS, "[[affected.map]]")
        if not isinstance(entry.get("when"), str):
            raise ConfigError("[[affected.map]] needs a string `when`")
        glob_list([entry["when"]], "[[affected.map]] when")
    return AffectedConfig(
        widen=glob_list(table.get("widen", []), "[affected] widen"),
        map=tuple(
            AffectedMapEntry(entry["when"], string_list(entry.get("to", []), "[[affected.map]] to"))
            for entry in entries
        ),
    )
