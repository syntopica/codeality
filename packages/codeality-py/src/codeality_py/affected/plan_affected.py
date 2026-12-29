"""Decide between nothing, the related tests of the changed modules, or the whole suite."""

from pathlib import Path

from codeality_py.affected.affected_config import AffectedConfig
from codeality_py.affected.affected_plan import AffectedPlan
from codeality_py.affected.changed_file import ChangedFile
from codeality_py.affected.mapped_sources import mapped_sources
from codeality_py.affected.widen_reason import widen_reason


def plan_affected(
    changed: tuple[ChangedFile, ...], config: AffectedConfig, root: Path, base: str
) -> AffectedPlan:
    """Return the plan for these changes."""
    reason = widen_reason(changed, config, root, base)
    if reason:
        return AffectedPlan(kind="full", reason=reason)
    present = tuple(file.path for file in changed if not file.deleted)
    modules = tuple(path for path in present if path.suffix == ".py")
    # A deleted file still counts as a change to what the map points at.
    mapped = mapped_sources(tuple(file.path for file in changed), config, root)
    ignored = tuple(path for path in present if path.suffix != ".py" and path not in mapped)
    sources = tuple(dict.fromkeys((*modules, *mapped)))
    if not sources:
        return AffectedPlan(kind="none", ignored=ignored)
    return AffectedPlan(kind="related", sources=sources, ignored=ignored)
