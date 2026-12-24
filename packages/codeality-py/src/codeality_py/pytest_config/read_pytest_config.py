"""Read the configuration file pytest would pick for a project."""

from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings
from codeality_py.pytest_config.read_ini_section import read_ini_section
from codeality_py.pytest_config.read_toml_table import read_toml_table
from codeality_py.pytest_config.settings_from_options import settings_from_options

# pytest's own order. A file of its own wins even when it sets nothing; the
# shared ones count only when they have a pytest section.
_OWN_FILES = ("pytest.toml", ".pytest.toml", "pytest.ini", ".pytest.ini")
_SHARED_FILES = ("pyproject.toml", "tox.ini", "setup.cfg")


def read_pytest_config(project_root: Path) -> PytestSettings:
    """Return the settings of the first file pytest would use, or empty ones."""
    for name in (*_OWN_FILES, *_SHARED_FILES):
        path = project_root / name
        options = (
            read_toml_table(path)
            if path.suffix == ".toml"
            else read_ini_section(path, "tool:pytest" if name == "setup.cfg" else "pytest")
        )
        if options is not None or (name in _OWN_FILES and path.is_file()):
            return settings_from_options(name, options or {})
    return PytestSettings()
