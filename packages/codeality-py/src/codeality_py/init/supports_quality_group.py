"""Whether a project's Python can install the quality group."""

from codeality_py.init.python_floor_minor import python_floor_minor

# The group carries syntopica-codeality-py, which needs Python 3.11.
_MINIMUM_MINOR = 11


def supports_quality_group(requires_python: str) -> bool:
    """Return False when the declared floor is below Python 3.11."""
    floor = python_floor_minor(requires_python)
    return floor is None or floor >= _MINIMUM_MINOR
