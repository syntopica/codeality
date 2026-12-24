"""Decide whether a path belongs to a configured test root."""

from pathlib import PurePosixPath

from codeality_py.config.baseline_config import BaselineConfig


def is_under_test_root(relative_path: str, config: BaselineConfig) -> bool:
    """Return whether the path is under a test root that holds only tests.

    A test root that contains a source root, such as ``.``, says where pytest
    starts looking and nothing about what the files there are.
    """
    path = PurePosixPath(relative_path)
    sources = [PurePosixPath(root) for root in config.source_roots]
    return any(
        path.is_relative_to(root) and not any(source.is_relative_to(root) for source in sources)
        for root in map(PurePosixPath, config.test_roots)
    )
