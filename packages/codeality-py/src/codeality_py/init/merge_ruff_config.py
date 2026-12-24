"""Merge the baseline ruff rules into an existing [tool.ruff] table."""

import tomlkit

from codeality_py.init.add_missing_rules import add_missing_rules
from codeality_py.init.move_legacy_lint_keys import move_legacy_lint_keys
from codeality_py.init.promote_table import promote_table
from codeality_py.init.read_asset import read_asset


def merge_ruff_config(pyproject_text: str) -> str:
    """Return the pyproject text with the baseline ruff rules merged in.

    Comments, key order and the layout of the rule arrays are preserved; the
    project's own selects and ignores are kept and extended, never replaced. A code the project selects by name is
    not ignored. Options written with dotted keys, inline or directly under
    [tool.ruff] are moved to [tool.ruff.lint], where ruff reads the result.
    """
    document = tomlkit.parse(pyproject_text)
    asset = tomlkit.parse(read_asset("ruff.toml"))
    tool = document.setdefault("tool", tomlkit.table(True))
    tool.setdefault("ruff", tomlkit.table())
    promote_table(tool, "ruff")
    ruff = tool["ruff"]
    ruff.setdefault("lint", tomlkit.table())
    promote_table(ruff, "lint")
    lint = ruff["lint"]
    move_legacy_lint_keys(ruff, lint)
    chosen = {str(code) for key in ("select", "extend-select") for code in lint.get(key, ())}
    add_missing_rules(lint, "select", [str(code) for code in asset["lint"]["select"]])
    add_missing_rules(
        lint, "ignore", [str(code) for code in asset["lint"]["ignore"] if code not in chosen]
    )
    lint.setdefault("per-file-ignores", tomlkit.table())
    promote_table(lint, "per-file-ignores")
    per_file = lint["per-file-ignores"]
    for pattern, codes in asset["lint"]["per-file-ignores"].items():
        if pattern not in per_file:
            per_file[pattern] = codes
    if "pydocstyle" not in lint:
        lint["pydocstyle"] = asset["lint"]["pydocstyle"]
    return tomlkit.dumps(document)
