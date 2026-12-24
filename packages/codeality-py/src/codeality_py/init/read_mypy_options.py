"""Find the mypy configuration a project keeps outside mypy.ini."""

from configparser import Error, RawConfigParser
from pathlib import Path

from codeality_py.init.read_toml import read_toml


def read_mypy_options(project_root: Path) -> tuple[str, frozenset[str]] | None:
    """Return the file mypy reads and the options it sets, or None.

    In mypy's own order, after ``mypy.ini``: ``.mypy.ini``, a pyproject.toml
    with ``[tool.mypy]``, then a setup.cfg with ``[mypy]``.
    """
    for name in (".mypy.ini", "pyproject.toml", "setup.cfg"):
        path = project_root / name
        if name == "pyproject.toml":
            table = read_toml(path).get("tool", {}).get("mypy")
            if table is not None:
                return (name, frozenset(table))
            continue
        parser = RawConfigParser()
        try:
            parser.read(path, encoding="utf-8")
        except (Error, UnicodeDecodeError):
            continue
        if parser.has_section("mypy"):
            return (name, frozenset(parser.options("mypy")))
    return None
