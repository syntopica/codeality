"""Variables a git hook exports that stop git finding the repository from a directory."""

# In a linked worktree git sets GIT_DIR without GIT_WORK_TREE, so a git run
# from a subdirectory takes that subdirectory for the top of the tree and
# reports every file outside it as deleted. A test that creates a repository
# would also write into the index of the commit that is running the hook.
HOOK_GIT_VARIABLES: tuple[str, ...] = ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE")
