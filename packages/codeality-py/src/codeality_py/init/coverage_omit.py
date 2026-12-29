"""The test files coverage would count as part of a source root."""

from pathlib import Path

from codeality_py.config.discover_source_roots import discover_source_roots
from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.config.holds_only_tests import holds_only_tests
from codeality_py.init.is_test_directory import is_test_directory


def coverage_omit(project_root: Path) -> tuple[str, ...]:
    """Return an omit pattern for every test root inside a source root.

    The gate measures a source root whole when no package can be named, and the
    tests run all of their own lines, which hides the code nothing runs. A test
    root that also holds product code is kept.
    """
    sources = discover_source_roots(project_root)
    return tuple(
        f"{tests}/*"
        for tests in (root.rstrip("/") for root in discover_test_roots(project_root))
        if any(source == "." != tests or tests.startswith(f"{source}/") for source in sources)
        and (is_test_directory(project_root / tests) or holds_only_tests(project_root / tests))
    )
