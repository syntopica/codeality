"""Whether ``addopts`` keeps pytest from collecting a file."""

from fnmatch import fnmatch
from pathlib import Path

from codeality_py.pytest_config.pytest_settings import PytestSettings


def ignored_by_options(path: Path, project_root: Path, settings: PytestSettings) -> bool:
    """Return whether ``--ignore`` or ``--ignore-glob`` names the file or a folder above it.

    pytest runs an ignored file when it is named on the command line, so
    ``affected`` must not name it.
    """
    candidates = (path, *path.parents)
    following = (*settings.addopts[1:], "")
    for word, after in zip(settings.addopts, following, strict=False):
        option, joined, value = word.partition("=")
        target = project_root / (value if joined else after)
        if option == "--ignore" and target in candidates:
            return True
        if option == "--ignore-glob" and any(
            fnmatch(str(candidate), str(target)) for candidate in candidates
        ):
            return True
    return False
