"""Infer the import packages a project provides as first party."""

from pathlib import Path

from codeality_py.config.discover_source_roots import discover_source_roots
from codeality_py.config.non_source_directories import NON_SOURCE_DIRECTORIES
from codeality_py.init.is_test_directory import is_test_directory


def first_party_packages(project_root: Path) -> tuple[str, ...]:
    """Return the import-package names found under the discovered roots.

    A tests package is not one: coverage of it alone would always be high.
    At the project root neither are docs, scripts and examples; under ``src``
    those are names a real package can have.
    """
    names: list[str] = []
    for root in discover_source_roots(project_root):
        base = project_root / root
        if (base / "__init__.py").is_file():
            if not is_test_directory(base):
                names.append(base.name)
        elif base.is_dir():
            names.extend(
                sorted(
                    entry.name
                    for entry in base.iterdir()
                    if (entry / "__init__.py").is_file()
                    and not is_test_directory(entry)
                    and not (root == "." and entry.name in NON_SOURCE_DIRECTORIES)
                )
            )
    return tuple(dict.fromkeys(names))
