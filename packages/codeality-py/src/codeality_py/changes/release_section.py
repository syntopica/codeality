"""One released section of a changelog."""

from typing import NamedTuple


class ReleaseSection(NamedTuple):
    """The notes of one release, with its version as a comparable tuple."""

    version: tuple[int, int, int]
    label: str
    body: str
