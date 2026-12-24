use std::path::Path;

use anyhow::Context;

use super::changed_file::ChangedFile;
use super::parse_name_status::parse_name_status;
use crate::engine::git_output::git_output;

/// Every file that differs from `base` in the working tree: committed since
/// it, staged, unstaged and untracked-but-not-ignored. Renames count as a
/// deletion plus an addition, so both sides are seen.
pub fn read_changed_files(root: &Path, base: &str) -> anyhow::Result<Vec<ChangedFile>> {
    let top = git_output(root, &["rev-parse", "--show-toplevel"])
        .with_context(|| format!("{} is not inside a git repository", root.display()))?;
    let top = std::fs::canonicalize(top.trim())?;
    // The closing `--` keeps git from reading a base that names a directory as
    // a path, which would compare the index and miss every committed change.
    let args = ["diff", "--name-status", "--no-renames", "-z", base, "--"];
    let diff =
        git_output(&top, &args).with_context(|| format!("git cannot diff against {base}"))?;
    let mut changed = parse_name_status(&top, &diff);
    let untracked = git_output(&top, &["ls-files", "--others", "--exclude-standard", "-z"])?;
    changed.extend(
        untracked
            .split('\0')
            .filter(|path| !path.is_empty())
            .map(|path| ChangedFile {
                path: top.join(path),
                deleted: false,
            }),
    );
    Ok(changed)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use crate::engine::git_command::git_command;

    fn run_git(dir: &Path, args: &[&str]) {
        let ok = git_command(dir).args(args).status().unwrap().success();
        assert!(ok, "git {args:?} failed");
    }

    #[test]
    fn sees_modified_and_untracked_files() {
        let dir = std::env::temp_dir().join(format!("baseline-changed-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let dir = std::fs::canonicalize(&dir).unwrap();
        run_git(&dir, &["init", "-q"]);
        run_git(&dir, &["config", "user.email", "t@example.com"]);
        run_git(&dir, &["config", "user.name", "t"]);
        std::fs::write(dir.join("a.rs"), "1").unwrap();
        run_git(&dir, &["add", "."]);
        run_git(&dir, &["commit", "-q", "-m", "init"]);
        std::fs::write(dir.join("a.rs"), "2").unwrap();
        std::fs::write(dir.join("b.rs"), "new").unwrap();
        let mut names: Vec<_> = read_changed_files(&dir, "HEAD")
            .unwrap()
            .iter()
            .map(|file| {
                file.path
                    .file_name()
                    .unwrap()
                    .to_string_lossy()
                    .into_owned()
            })
            .collect();
        names.sort();
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(names, vec!["a.rs", "b.rs"]);
    }
}
