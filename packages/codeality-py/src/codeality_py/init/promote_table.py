"""Give a dotted or inline table a header of its own."""

from tomlkit.container import OutOfOrderTableProxy
from tomlkit.items import AbstractTable, Table

from codeality_py.init.rebuilt_table import rebuilt_table
from codeality_py.init.table_entries import table_entries


def promote_table(holder: AbstractTable | OutOfOrderTableProxy, name: str) -> None:
    """Rewrite ``holder[name]`` as a header table unless it already is one.

    Keys added to ``lint.select = [...]`` or ``lint = { ... }`` land outside
    ``lint`` or on the same line, so ruff would not read them or not parse the
    file at all.
    """
    entries = [(key, item) for key, item in table_entries(holder) if key.key == name]
    if all(isinstance(item, Table) and not key.is_dotted() for key, item in entries):
        return
    fresh = rebuilt_table(holder[name])
    del holder[name]
    holder[name] = fresh
