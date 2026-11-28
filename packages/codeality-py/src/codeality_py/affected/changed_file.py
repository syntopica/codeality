"""A file the repository reports as changed."""

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, slots=True)
class ChangedFile:
    """The absolute path of a changed file, and whether it is gone."""

    path: Path
    deleted: bool
