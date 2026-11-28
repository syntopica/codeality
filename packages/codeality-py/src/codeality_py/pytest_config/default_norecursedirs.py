"""The directories pytest does not recurse into unless told otherwise."""

# pytest's documented default for the ``norecursedirs`` option.
DEFAULT_NORECURSEDIRS: tuple[str, ...] = (
    "*.egg",
    ".*",
    "_darcs",
    "build",
    "CVS",
    "dist",
    "node_modules",
    "venv",
    "{arch}",
)
