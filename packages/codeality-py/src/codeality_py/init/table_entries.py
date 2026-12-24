"""Reach the raw entries behind one tomlkit table."""

from collections.abc import Iterator

from tomlkit.container import OutOfOrderTableProxy
from tomlkit.items import AbstractTable, Item, Key


def table_entries(holder: AbstractTable | OutOfOrderTableProxy) -> Iterator[tuple[Key, Item]]:
    """Yield each key and item, over every part of a table written in pieces."""
    parts = holder._tables if isinstance(holder, OutOfOrderTableProxy) else [holder]
    for part in parts:
        for key, item in part.value.body:
            if key is not None:
                yield key, item
