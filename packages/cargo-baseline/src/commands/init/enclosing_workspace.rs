use std::path::{Path, PathBuf};

use crate::engine::read_workspace::read_workspace;

/// The root of the workspace `project` is a member of, canonical, when that
/// is another directory. A project Cargo cannot read belongs to none: it may
/// sit below a workspace that does not list it.
pub fn enclosing_workspace(project: &Path) -> Option<PathBuf> {
    let project = project.canonicalize().ok()?;
    if !project.join("Cargo.toml").exists() {
        return None;
    }
    let workspace = read_workspace(&project).ok()?;
    (workspace.root != project).then_some(workspace.root)
}
