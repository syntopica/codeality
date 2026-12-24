"""The functions Python itself calls on a module (PEP 562)."""

MODULE_HOOKS: frozenset[str] = frozenset({"__getattr__", "__dir__"})
