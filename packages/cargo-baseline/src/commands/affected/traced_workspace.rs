use std::path::PathBuf;

use crate::engine::workspace_package::WorkspacePackage;

/// The workspace with every crate whose source a change can reach it through.
#[derive(Debug, Default)]
pub struct TracedWorkspace {
    pub root: PathBuf,
    pub members: Vec<WorkspacePackage>,
    /// Crates of this machine that are no member: path dependencies outside the
    /// workspace, their own path dependencies, and `[patch]` directories.
    pub outside: Vec<WorkspacePackage>,
    /// The packages of `Cargo.lock`, each with the names it depends on.
    pub locked: Vec<(String, Vec<String>)>,
}
