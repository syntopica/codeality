"""Fill a shipped asset's project-dependent values in."""

from pathlib import Path, PurePosixPath

from codeality_py.config.discover_source_roots import discover_source_roots
from codeality_py.config.discover_test_roots import discover_test_roots
from codeality_py.init.allows_python_minor import allows_python_minor
from codeality_py.init.coverage_packages import coverage_packages
from codeality_py.init.current_branch import current_branch
from codeality_py.init.first_party_packages import first_party_packages
from codeality_py.init.python_floor_minor import python_floor_minor
from codeality_py.init.read_requires_python import read_requires_python
from codeality_py.init.render_nested_workflow import render_nested_workflow
from codeality_py.init.repository_root import repository_root

# The lowest interpreter the quality group itself supports, and the newest one
# the shipped matrix exercises.
_LOWEST_MINOR = 11
_NEWEST_MINOR = 13


def render_asset(content: str, project_root: Path) -> str:
    """Return the asset text with discovered roots and packages substituted.

    When nothing can be discovered, the CHANGE_ME placeholder stays: an honest
    placeholder beats a guessed package name. The CI matrix and ruff's
    target-version follow the project's requires-python: a matrix cell outside
    it fails on ``uv sync`` before the gate ever runs. The
    workflow listens on the branch the project is checked out on: two of the
    first eight adopters lived on ``master`` and on a feature branch, and a
    workflow watching ``main`` never ran for either.
    """
    roots = ", ".join(f'"{root}"' for root in discover_source_roots(project_root))
    rendered = content.replace('source-roots = ["src"]', f"source-roots = [{roots}]")
    tests = ", ".join(f'"{root}"' for root in discover_test_roots(project_root))
    rendered = rendered.replace('test-roots = ["tests"]', f"test-roots = [{tests}]")
    packages = first_party_packages(project_root)
    if packages:
        rendered = rendered.replace("CHANGE_ME", packages[0])
    measured = coverage_packages(project_root)
    if measured:
        quoted = ", ".join(f'"{package}"' for package in measured)
        named = quoted if len(measured) == 1 else f"[{quoted}]"
        rendered = rendered.replace(
            "respect-gitignore",
            f"import-package = {named}\nrespect-gitignore",
            1,
        )
    requires_python = read_requires_python(project_root)
    floor = python_floor_minor(requires_python)
    lowest = max(floor or _LOWEST_MINOR, _LOWEST_MINOR)
    newest = max(lowest, _NEWEST_MINOR)
    allowed = [
        minor for minor in range(lowest, newest + 1) if allows_python_minor(requires_python, minor)
    ] or [lowest]
    minors = sorted({allowed[0], allowed[-1]})
    matrix = ", ".join(f"'3.{minor}'" for minor in minors)
    rendered = rendered.replace("python-version: ['3.11', '3.13']", f"python-version: [{matrix}]")
    rendered = rendered.replace('target-version = "py311"', f'target-version = "py3{lowest}"')
    branch = current_branch(project_root)
    if branch:
        rendered = rendered.replace("branches: [main]", f"branches: [{branch}]")
    relative = project_root.relative_to(repository_root(project_root))
    if relative.parts and "runs-on: ubuntu-latest" in rendered:
        rendered = render_nested_workflow(rendered, PurePosixPath(*relative.parts))
    return rendered
