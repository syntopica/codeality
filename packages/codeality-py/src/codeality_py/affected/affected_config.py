"""The ``[affected]`` table of codeality-py.toml."""

from dataclasses import dataclass

from codeality_py.affected.affected_map_entry import AffectedMapEntry


@dataclass(frozen=True, slots=True)
class AffectedConfig:
    """Dependencies no import expresses, relative to the project root."""

    widen: tuple[str, ...] = ()
    map: tuple[AffectedMapEntry, ...] = ()
