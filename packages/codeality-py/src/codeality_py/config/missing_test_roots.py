"""The test roots that are not on disk."""

from codeality_py.config.baseline_config import BaselineConfig


def missing_test_roots(config: BaselineConfig) -> tuple[str, ...]:
    """Return them; init names ``tests`` before a new project has one."""
    return tuple(root for root in config.test_roots if not (config.project_root / root).exists())
