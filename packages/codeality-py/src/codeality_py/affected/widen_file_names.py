"""File names whose change can reach every test without an import."""

# The runner's own configuration and fixtures, dependency manifests and
# lockfiles, environment files. Matched against the base name, wherever the
# file is inside the project.
WIDEN_FILE_NAMES: tuple[str, ...] = (
    "conftest.py",
    "pytest.toml",
    ".pytest.toml",
    "pytest.ini",
    ".pytest.ini",
    "tox.ini",
    "setup.cfg",
    "setup.py",
    "noxfile.py",
    "pyproject.toml",
    "codeality-py.toml",
    ".coveragerc",
    ".python-version",
    "uv.lock",
    "poetry.lock",
    "Pipfile.lock",
    "pdm.lock",
    "requirements*.txt",
    "constraints*.txt",
    ".env*",
)
