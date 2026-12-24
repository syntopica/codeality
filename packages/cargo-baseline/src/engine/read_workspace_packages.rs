use std::path::Path;

use super::read_workspace::read_workspace;
use super::workspace_package::WorkspacePackage;

/// The members of the workspace `dir` belongs to. See `read_workspace`.
pub fn read_workspace_packages(dir: &Path) -> anyhow::Result<Vec<WorkspacePackage>> {
    Ok(read_workspace(dir)?.packages)
}
