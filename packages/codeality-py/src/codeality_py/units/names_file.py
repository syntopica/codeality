"""Decide whether a file name is one of the spellings of a declaration name."""

import re

from codeality_py.units.split_at_capitals import split_at_capitals
from codeality_py.units.to_snake_case import to_snake_case

_BEFORE_DIGIT = re.compile(r"(?<=[a-z])_(?=\d)")


def names_file(name: str, stem: str) -> bool:
    """Return whether the stem spells the name in snake_case.

    Where a digit starts its own word is a matter of taste, so vector_2d is as
    good as vector2d. A split at every capital, which makes Vector2D into
    vector2_d, was the only accepted form up to 0.4 and stays valid. Every
    other boundary has to be there: userrepository does not name
    UserRepository.
    """
    if stem == "_".join(split_at_capitals(word) for word in name.split("_")):
        return True
    return _BEFORE_DIGIT.sub("", stem) == _BEFORE_DIGIT.sub("", to_snake_case(name))
