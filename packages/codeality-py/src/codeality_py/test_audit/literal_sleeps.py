"""The sleeps a Python file performs for a literal number of seconds."""

import ast
from pathlib import Path

from codeality_py.test_audit.called_name import called_name
from codeality_py.test_audit.timing_names import timing_names
from codeality_py.test_audit.unbounded_awaits import unbounded_awaits


def literal_sleeps(path: Path) -> tuple[tuple[int, float], ...]:
    """Return ``(line, seconds)`` for each ``time.sleep(n)`` and ``asyncio.sleep(n)`` with a literal ``n``.

    The module and the function are followed under any name the file imports
    them as. A bare ``sleep(n)`` counts only when it is imported from ``time``
    or ``asyncio``, so a project function of that name is not read as the real
    one. ``asyncio.sleep`` counts only where it is awaited with no
    deadline: a timeout or a cancel ends any other one early.
    """
    try:
        tree = ast.parse(path.read_bytes(), filename=str(path))
    except (SyntaxError, ValueError, OSError, RecursionError):
        return ()
    names = timing_names(tree)
    awaited = unbounded_awaits(tree, names)
    found: list[tuple[int, float]] = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or len(node.args) != 1:
            continue
        target = called_name(node.func, names)
        if target != "time.sleep" and not (target == "asyncio.sleep" and node in awaited):
            continue
        argument = node.args[0]
        if isinstance(argument, ast.Constant):
            value = argument.value
            if isinstance(value, int | float) and not isinstance(value, bool):
                found.append((node.lineno, float(value)))
    return tuple(found)
