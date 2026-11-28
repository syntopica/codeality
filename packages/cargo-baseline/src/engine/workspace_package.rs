use std::path::PathBuf;

use super::package_target::PackageTarget;

/// A workspace member: where it lives, the workspace members it depends on
/// (normal, dev and build) and its targets.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WorkspacePackage {
    pub name: String,
    pub dir: PathBuf,
    pub dependencies: Vec<String>,
    pub targets: Vec<PackageTarget>,
}
