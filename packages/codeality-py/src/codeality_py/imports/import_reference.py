"""One import a module performs."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ImportReference:
    """``from <level dots><module> import <names>``; ``import m`` has no names."""

    level: int
    module: str
    names: tuple[str, ...] = ()
