"""The sleeps a Python file performs for a literal number of seconds."""

import ast
from pathlib import Path


def literal_sleeps(path: Path) -> tuple[tuple[int, float], ...]:
    """Return ``(line, seconds)`` for each ``time.sleep(n)`` and ``asyncio.sleep(n)`` with a literal ``n``.

    A bare ``sleep(n)`` counts only when the file imports ``sleep`` from
    ``time`` or ``asyncio``, so a project function of that name is not read as
    the real one.
    """
    try:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    except (SyntaxError, ValueError, OSError):
        return ()
    imported = any(
        isinstance(node, ast.ImportFrom)
        and node.module in {"time", "asyncio"}
        and any(alias.name == "sleep" and alias.asname is None for alias in node.names)
        for node in ast.walk(tree)
    )
    found: list[tuple[int, float]] = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or len(node.args) != 1:
            continue
        function = node.func
        qualified = (
            isinstance(function, ast.Attribute)
            and function.attr == "sleep"
            and isinstance(function.value, ast.Name)
            and function.value.id in {"time", "asyncio"}
        )
        bare = isinstance(function, ast.Name) and function.id == "sleep" and imported
        argument = node.args[0]
        if (qualified or bare) and isinstance(argument, ast.Constant):
            value = argument.value
            if isinstance(value, int | float) and not isinstance(value, bool):
                found.append((node.lineno, float(value)))
    return tuple(found)
