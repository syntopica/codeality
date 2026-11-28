"""What the inner-loop run will do."""

from dataclasses import dataclass
from pathlib import Path
from typing import Literal


@dataclass(frozen=True, slots=True)
class AffectedPlan:
    """The whole suite, the tests reached from some sources, or nothing."""

    kind: Literal["full", "related", "none"]
    # Why the whole suite runs; empty otherwise.
    reason: str = ""
    # The changed modules, and the mapped ones, that tests are traced from.
    sources: tuple[Path, ...] = ()
    # Changed files the import graph does not trace.
    ignored: tuple[Path, ...] = ()
