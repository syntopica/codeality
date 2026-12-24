"""The test files a project's pytest runs."""

from pathlib import Path

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.imports.find_test_files import find_test_files
from codeality_py.pytest_config.collection_roots import collection_roots
from codeality_py.pytest_config.ignored_by_options import ignored_by_options
from codeality_py.pytest_config.pytest_settings import PytestSettings


def collected_tests(config: BaselineConfig, settings: PytestSettings) -> tuple[Path, ...]:
    """Return the sorted files a bare ``pytest`` collects, plus the configured test roots.

    The test roots ``check`` falls back to are a guess, so only roots that
    differ from it add to what pytest itself is told.
    """
    root = config.project_root.resolve()
    configured = () if config.test_roots == discover_test_roots(root) else config.test_roots
    starts = (*collection_roots(root, settings), *configured)
    found = find_test_files(root, starts, settings.python_files, settings.norecursedirs)
    return tuple(path for path in found if not ignored_by_options(path, root, settings))
