use std::path::{Path, PathBuf};

/// The nearest ancestor of `project` that holds a `.git`, or the project
/// itself outside a repository. GitHub reads workflows only from there.
pub fn repository_root(project: &Path) -> PathBuf {
    project
        .ancestors()
        .find(|dir| dir.join(".git").exists())
        .unwrap_or(project)
        .to_path_buf()
}
