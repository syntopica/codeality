"""Whether a call waits for the coroutine it is given."""

import ast

from codeality_py.test_audit.called_name import called_name


def runs_to_the_end(call: ast.Call, names: dict[str, str]) -> bool:
    """Tell whether the call blocks until the coroutine it is given ends."""
    is_loop_method = isinstance(call.func, ast.Attribute) and call.func.attr == "run_until_complete"
    return is_loop_method or called_name(call.func, names) == "asyncio.run"
