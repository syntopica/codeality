"""The environment git needs to find the repository from its working directory."""

from collections.abc import Mapping

from codeality_py.affected.hook_git_variables import HOOK_GIT_VARIABLES


def repository_discovery_env(environ: Mapping[str, str]) -> dict[str, str]:
    """Return ``environ`` without the variables a git hook pins to one checkout."""
    return {name: value for name, value in environ.items() if name not in HOOK_GIT_VARIABLES}
