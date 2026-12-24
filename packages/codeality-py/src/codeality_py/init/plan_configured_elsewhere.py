"""Report settings a project keeps in a file init does not write."""

from pathlib import Path

from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.plan_disposition import PlanDisposition


def plan_configured_elsewhere(target: Path, source: str, missing: tuple[str, ...]) -> ManagedFile:
    """Return a conflict naming what ``source`` lacks, or unchanged.

    Writing ``target`` beside ``source`` would make the tool read only one of
    them, so there is no content to force.
    """
    if not missing:
        return ManagedFile(target, PlanDisposition.UNCHANGED, f"already set in {source}")
    detail = f"not written: {source} is in use; add to it: {', '.join(missing)}"
    return ManagedFile(target, PlanDisposition.CONFLICT, detail)
