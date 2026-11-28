"""Which test files depend on a set of changed files."""

from collections import defaultdict
from pathlib import Path


def tests_reaching(
    graph: dict[Path, tuple[Path, ...]], tests: tuple[Path, ...], changed: tuple[Path, ...]
) -> tuple[Path, ...]:
    """Return the tests that are, or transitively import, a changed file."""
    dependents: dict[Path, list[Path]] = defaultdict(list)
    for file, targets in graph.items():
        for target in targets:
            dependents[target].append(file)
    reached = set(changed)
    pending = list(changed)
    while pending:
        for dependent in dependents[pending.pop()]:
            if dependent not in reached:
                reached.add(dependent)
                pending.append(dependent)
    return tuple(test for test in tests if test in reached)
