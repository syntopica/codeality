"""Read ``import-package``, one name or a list of them."""

from typing import Any

from codeality_py.config.string_list import string_list


def parse_import_packages(value: Any) -> tuple[str, ...]:
    """Return the import packages whose coverage the gate measures."""
    return (value,) if isinstance(value, str) else string_list(value, "import-package")
