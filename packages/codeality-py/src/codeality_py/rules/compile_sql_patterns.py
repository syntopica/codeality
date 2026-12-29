"""Compile the shared SQL patterns."""

import re

from codeality_py.rules.compile_sql_chain import compile_sql_chain


def compile_sql_patterns(
    patterns: tuple[str, ...], flags: re.RegexFlag
) -> tuple[tuple[re.Pattern[str], ...], ...]:
    """Join the patterns without a <gap> into few chains, and give each other one its own.

    Those that begin with <start> share it: repeated in every branch of one
    alternation, it is tried again for each of them at every character.
    """
    plain = [pattern for pattern in patterns if "<gap>" not in pattern]
    anchored = [p.removeprefix("<start>") for p in plain if p.startswith("<start>")]
    joined = (
        "|".join(pattern for pattern in plain if not pattern.startswith("<start>")),
        f"<start>(?:{'|'.join(anchored)})",
    )
    gapped = [pattern for pattern in patterns if "<gap>" in pattern]
    return tuple(compile_sql_chain(pattern, flags) for pattern in (*joined, *gapped))
