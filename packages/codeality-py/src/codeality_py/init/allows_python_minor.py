"""Whether a ``requires-python`` accepts the interpreters of a minor version."""

import re

_CLAUSE = re.compile(r"(>=|<=|~=|===?|!=|<|>)\s*3((?:\.\d+)*)(\.\*)?")


def allows_python_minor(requires_python: str, minor: int) -> bool:
    """Return whether some patch release of 3.``minor`` after ``.0`` is accepted.

    A CI cell names a minor and runs a late patch of it, so ``<=3.12``, which
    accepts 3.12.0 alone, leaves 3.12 out. A clause this cannot read rejects
    nothing.
    """
    clauses = [
        (operator, tuple(int(part) for part in ("3" + release).split(".")), bool(wildcard))
        for operator, release, wildcard in _CLAUSE.findall(requires_python)
    ]

    def accepts(version: tuple[int, ...], clause: tuple[str, tuple[int, ...], bool]) -> bool:
        operator, bound, wildcard = clause
        same = version[: len(bound)] == bound
        full = (*bound, 0, 0)[:3]
        return {
            ">=": version >= full,
            ">": version > full,
            "<=": version <= full,
            "<": version < full,
            "~=": version >= full and version[: len(bound) - 1] == bound[:-1],
            "!=": not same if wildcard else version != full,
        }.get(operator, same if wildcard else version == full)

    return any(
        all(accepts((3, minor, patch), clause) for clause in clauses) for patch in range(1, 100)
    )
