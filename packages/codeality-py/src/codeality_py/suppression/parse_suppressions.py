"""Read the suppression comments out of one file."""

from codeality_py.suppression.find_markers import find_markers
from codeality_py.suppression.parse_marker import parse_marker
from codeality_py.suppression.suppression import Suppression


def parse_suppressions(text: str) -> tuple[tuple[Suppression, ...], tuple[str, ...]]:
    """Return the suppressions found, plus warnings for malformed ones."""
    suppressions: list[Suppression] = []
    warnings: list[str] = []
    for number, marker in find_markers(text):
        suppression, warning = parse_marker(marker, number)
        if suppression is not None:
            suppressions.append(suppression)
        if warning is not None:
            warnings.append(warning)
    return tuple(suppressions), tuple(warnings)
