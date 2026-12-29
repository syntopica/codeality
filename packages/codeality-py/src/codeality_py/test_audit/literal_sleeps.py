"""The sleeps a Python file performs for a literal number of seconds."""

import ast
from pathlib import Path

from codeality_py.test_audit.unbounded_awaits import unbounded_awaits


def literal_sleeps(path: Path) -> tuple[tuple[int, float], ...]:
    """Return ``(line, seconds)`` for each ``time.sleep(n)`` and ``asyncio.sleep(n)`` with a literal ``n``.

    A bare ``sleep(n)`` counts only when the file imports ``sleep`` from
    ``time`` or ``asyncio``, so a project function of that name is not read as
    the real one. ``asyncio.sleep`` counts only where it is awaited with no
    deadline: a timeout or a cancel ends any other one early.
    """
    try:
        tree = ast.parse(path.read_bytes(), filename=str(path))
    except (SyntaxError, ValueError, OSError, RecursionError):
        return ()
    imported = {
        node.module
        for node in ast.walk(tree)
        if isinstance(node, ast.ImportFrom)
        and node.module in {"time", "asyncio"}
        and any(alias.name == "sleep" and alias.asname is None for alias in node.names)
    }
    awaited = unbounded_awaits(tree)
    found: list[tuple[int, float]] = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or len(node.args) != 1:
            continue
        function = node.func
        module = ""
        if isinstance(function, ast.Attribute) and function.attr == "sleep":
            module = function.value.id if isinstance(function.value, ast.Name) else ""
        elif isinstance(function, ast.Name) and function.id == "sleep" and imported:
            module = "time" if "time" in imported else "asyncio"
        if module != "time" and not (module == "asyncio" and node in awaited):
            continue
        argument = node.args[0]
        if isinstance(argument, ast.Constant):
            value = argument.value
            if isinstance(value, int | float) and not isinstance(value, bool):
                found.append((node.lineno, float(value)))
    return tuple(found)
