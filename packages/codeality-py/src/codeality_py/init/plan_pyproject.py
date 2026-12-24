"""Plan every edit codeality-py makes to pyproject.toml, as one file."""

import tomllib
from pathlib import Path

from codeality_py.init.describe_pyproject_changes import describe_pyproject_changes
from codeality_py.init.managed_file import ManagedFile
from codeality_py.init.merge_pyproject_sections import merge_pyproject_sections
from codeality_py.init.merge_ruff_config import merge_ruff_config
from codeality_py.init.missing_ruff_codes import missing_ruff_codes
from codeality_py.init.plan_disposition import PlanDisposition
from codeality_py.init.supports_quality_group import supports_quality_group


def plan_pyproject(project_root: Path) -> ManagedFile:
    """Return one plan entry covering the ruff merge and the owned tables.

    Both edits are computed in sequence against the same text. Planning them
    as two entries would have the second overwrite the first, because each
    would start from the untouched file on disk. The result is parsed again
    before it is offered: a layout the merge cannot edit is a conflict, never
    a file ruff cannot read. A file that ends every line with CRLF keeps doing
    so, or the whole of it would show as changed.
    """
    pyproject = project_root / "pyproject.toml"
    if not pyproject.is_file():
        return ManagedFile(pyproject, PlanDisposition.CONFLICT, "no pyproject.toml to merge into")
    raw = pyproject.read_bytes().decode("utf-8")
    uses_crlf = "\r\n" in raw and "\n" not in raw.replace("\r\n", "")
    original = raw.replace("\r\n", "\n") if uses_crlf else raw
    before = tomllib.loads(original)
    has_ruff = "ruff" in before.get("tool", {})
    merged = merge_pyproject_sections(
        merge_ruff_config(original) if has_ruff else original, project_root
    )
    try:
        after = tomllib.loads(merged)
    except tomllib.TOMLDecodeError:
        after = {}
    if not after or (has_ruff and missing_ruff_codes({"lint": after["tool"]["ruff"]["lint"]})):
        detail = "its layout cannot be merged; write [tool.ruff.lint] as a table of its own"
        return ManagedFile(pyproject, PlanDisposition.CONFLICT, detail)
    note = ""
    if not supports_quality_group(str(before.get("project", {}).get("requires-python", ""))):
        note = "; no quality group: codeality-py needs Python 3.11"
    if after == before:
        return ManagedFile(pyproject, PlanDisposition.UNCHANGED, f"already current{note}")
    detail = f"{describe_pyproject_changes(before, after)}{note}"
    content = merged.replace("\n", "\r\n") if uses_crlf else merged
    return ManagedFile(pyproject, PlanDisposition.MERGE, detail, content)
