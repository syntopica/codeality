"""Read a list of rule codes from configuration."""

from typing import Any

from codeality_py.config.config_error import ConfigError
from codeality_py.config.string_list import string_list
from codeality_py.model.rule_code import RuleCode


def parse_rule_codes(raw: Any) -> tuple[RuleCode, ...]:
    """Return the codes, raising on any the tool does not define."""
    codes: list[RuleCode] = []
    for value in string_list(raw, "[[overrides]] disable"):
        try:
            codes.append(RuleCode(value))
        except ValueError as error:
            raise ConfigError(f"unknown rule code in [[overrides]]: {value}") from error
    return tuple(codes)
