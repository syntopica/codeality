"""Refuse a check of no source file, and name the roots that added nothing."""

from pathlib import Path

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.config_error import ConfigError


def scan_scope_warnings(
    config: BaselineConfig, found: tuple[Path, ...], checked: tuple[Path, ...]
) -> tuple[str, ...]:
    """Return a warning per empty source root and per missing test root.

    ``found`` are the files under the roots and ``checked`` the ones no role
    excludes. No checked file under any source root is a configuration error,
    however many tests there are: a check of nothing must not pass. A missing
    test root is only a warning, because init names ``tests`` before a new
    project has one.
    """
    project_root = config.project_root.resolve()

    def holds(root: str, files: tuple[Path, ...]) -> bool:
        return any(path.is_relative_to(project_root / root) for path in files)

    empty = tuple(root for root in config.source_roots if not holds(root, checked))
    if len(empty) == len(config.source_roots):
        roots = ", ".join(empty)
        if any(holds(root, found) for root in empty):
            raise ConfigError(f"[roles] excluded leaves no file to check under {roots}")
        raise ConfigError(f"no Python file under {roots}; set source-roots to where the code is")
    return (
        *(f"source root {root} holds no Python file to check" for root in empty),
        *(
            f"test root {root} does not exist"
            for root in config.test_roots
            if not (project_root / root).exists()
        ),
    )
