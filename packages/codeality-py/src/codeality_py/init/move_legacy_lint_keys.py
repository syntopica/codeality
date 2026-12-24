"""Move lint options out of the top level of a ruff configuration."""

from tomlkit.container import OutOfOrderTableProxy
from tomlkit.items import AbstractTable

from codeality_py.init.legacy_lint_keys import LEGACY_LINT_KEYS


def move_legacy_lint_keys(ruff: AbstractTable | OutOfOrderTableProxy, lint: AbstractTable) -> None:
    """Move each deprecated top-level option into ``lint`` when it is not there.

    Ruff prefers the ``lint`` option over the top-level one, so adding
    ``lint.select`` beside a top-level ``select`` would switch off the rules the
    project chose.
    """
    for key in LEGACY_LINT_KEYS:
        if key in ruff and key not in lint:
            value = ruff[key]
            del ruff[key]
            lint[key] = value
