"""Find the source roots of a project that does not configure them."""

from pathlib import Path

from codeality_py.config.declared_source_roots import declared_source_roots
from codeality_py.config.default_source_roots import default_source_roots
from codeality_py.config.outermost_roots import outermost_roots


def discover_source_roots(project_root: Path) -> tuple[str, ...]:
    """Return ``src`` or the top-level packages, plus the declared layout.

    Firmware hosts keep their package under ``host/src``, which only their
    pyproject.toml can reveal. The declaration adds to the default instead of
    replacing it: a ``pythonpath`` of ``tools`` names a helper folder, not the
    whole product.
    """
    found = (*default_source_roots(project_root), *declared_source_roots(project_root))
    if found:
        return outermost_roots(found)
    return ("src",) if (project_root / "src").is_dir() else (".",)
