use std::path::{Path, PathBuf};

use crate::engine::workspace::Workspace;

/// The directory whose `baseline.toml` and version stamp apply to a check
/// started in `dir`: its own when it has a `baseline.toml`, and otherwise the
/// root of its workspace, as for `affected` and `audit`.
pub(super) fn configuration_dir(dir: &Path, workspace: &Workspace) -> PathBuf {
    let is_root = dir
        .canonicalize()
        .is_ok_and(|canonical| canonical == workspace.root);
    if is_root || dir.join("baseline.toml").is_file() {
        return dir.to_path_buf();
    }
    workspace.root.clone()
}
