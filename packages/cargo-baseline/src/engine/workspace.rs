use std::path::PathBuf;

use super::workspace_package::WorkspacePackage;

/// A Cargo workspace, or a lone package, as `cargo metadata` describes it.
#[derive(Debug)]
pub struct Workspace {
    pub root: PathBuf,
    pub packages: Vec<WorkspacePackage>,
}
