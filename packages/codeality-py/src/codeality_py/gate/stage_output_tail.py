"""The end of what a stage printed, saying when that is not all of it."""

import shlex

# Room for some seventy findings, so a CI log stays readable.
_LIMIT = 8000


def stage_output_tail(output: str, command: tuple[str, ...]) -> str:
    """Return the output, or a note and its last whole lines when it is too long.

    The end is kept because tools print their summary there. A single line over
    the limit is cut inside, so the reader still sees something of it.
    """
    if len(output) <= _LIMIT:
        return output
    tail = output[-_LIMIT:]
    if output[-_LIMIT - 1] != "\n":
        tail = tail.partition("\n")[2] or tail
    return (
        f"[{len(output) - len(tail)} characters left out above; "
        f"run `{shlex.join(command)}` to see all of it]\n{tail}"
    )
