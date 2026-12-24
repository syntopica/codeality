"""Which baseline rule codes a ruff configuration does not carry."""

from typing import Any

import tomlkit

from codeality_py.init.read_asset import read_asset


def missing_ruff_codes(ruff: dict[str, Any]) -> tuple[str, ...]:
    """Return the missing codes as ``select X`` or ``ignore X``.

    A code the configuration selects by name is never reported as a missing
    ignore.
    """
    lint = {**ruff, **ruff.get("lint", {})}
    selected = {*lint.get("select", ()), *lint.get("extend-select", ())}
    ignored = {*lint.get("ignore", ()), *lint.get("extend-ignore", ())}
    asset = tomlkit.parse(read_asset("ruff.toml")).unwrap()["lint"]
    return (
        *(f"select {code}" for code in asset["select"] if code not in selected),
        *(f"ignore {code}" for code in asset["ignore"] if code not in ignored | selected),
    )
