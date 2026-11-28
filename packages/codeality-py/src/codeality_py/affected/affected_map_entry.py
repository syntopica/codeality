"""One dependency no import expresses."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AffectedMapEntry:
    """A change matching ``when`` also reaches the ``to`` files or directories."""

    when: str
    to: tuple[str, ...]
