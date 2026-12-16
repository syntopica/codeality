"""One planned file as a JSON line, for `init --json`."""

import json
import os
from pathlib import Path

from codeality_py.init.managed_file import ManagedFile


def render_plan_json(managed: ManagedFile, root: Path) -> str:
    """Return the line. Its path is relative to the project, with `/`."""
    return json.dumps(
        {
            "path": Path(os.path.relpath(managed.path.resolve(), root)).as_posix(),
            "disposition": managed.disposition.value,
            "detail": managed.detail,
            "content": managed.content,
        },
        ensure_ascii=False,
    )
