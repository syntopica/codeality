"""Copy a table into one written with its own header."""

import tomlkit
from tomlkit.items import AbstractTable, Table


def rebuilt_table(table: AbstractTable) -> Table:
    """Return the same data as header tables, plain keys before nested ones."""
    fresh = tomlkit.table()
    for key, value in table.items():
        if not isinstance(value, AbstractTable):
            fresh.append(key, value)
    for key, value in table.items():
        if isinstance(value, AbstractTable):
            fresh.append(key, rebuilt_table(value))
    return fresh
