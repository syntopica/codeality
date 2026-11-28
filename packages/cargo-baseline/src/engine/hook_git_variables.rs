/// Variables git exports to a hook. In a linked worktree it sets `GIT_DIR`
/// without `GIT_WORK_TREE`, so a git run from a subdirectory takes that
/// subdirectory for the top of the tree and reports every file outside it as
/// deleted.
pub const HOOK_GIT_VARIABLES: [&str; 3] = ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"];
