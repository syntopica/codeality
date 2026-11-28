use std::path::Path;
use std::process::Command;

use super::hook_git_variables::HOOK_GIT_VARIABLES;

/// A `git` command in `cwd` that finds the repository from `cwd`, even when
/// run from inside a git hook.
pub fn git_command(cwd: &Path) -> Command {
    let mut command = Command::new("git");
    command.current_dir(cwd);
    for name in HOOK_GIT_VARIABLES {
        command.env_remove(name);
    }
    command
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn removes_every_variable_a_hook_exports() {
        let command = git_command(Path::new("."));
        let mut removed: Vec<_> = command
            .get_envs()
            .filter(|(_, value)| value.is_none())
            .map(|(name, _)| name.to_string_lossy().into_owned())
            .collect();
        removed.sort();
        assert_eq!(removed, vec!["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"]);
    }
}
