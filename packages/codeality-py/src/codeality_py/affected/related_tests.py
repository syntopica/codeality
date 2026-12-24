"""The test files that reach a set of changed sources."""

from pathlib import Path

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.imports.build_import_graph import build_import_graph
from codeality_py.imports.collected_tests import collected_tests
from codeality_py.imports.member_roots import member_roots
from codeality_py.imports.search_roots import search_roots
from codeality_py.imports.tests_reaching import tests_reaching
from codeality_py.pytest_config.pytest_settings import PytestSettings


def related_tests(
    sources: tuple[Path, ...], config: BaselineConfig, settings: PytestSettings
) -> tuple[Path, ...]:
    """Return the sorted test files that are, or import, one of ``sources``."""
    root = config.project_root.resolve()
    tests = collected_tests(config, settings)
    source_roots = (*config.source_roots, *member_roots(tests, root))
    roots = search_roots(root, source_roots, settings.pythonpath)
    graph = build_import_graph(tests, roots, root)
    return tests_reaching(graph, tests, tuple(path.resolve() for path in sources))
