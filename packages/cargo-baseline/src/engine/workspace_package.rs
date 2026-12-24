use std::path::PathBuf;

use super::package_target::PackageTarget;

/// A package: where it lives, the names of the packages it depends on (normal,
/// dev and build), the directories of those it names by `path`, and its targets.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WorkspacePackage {
    pub name: String,
    pub dir: PathBuf,
    pub dependencies: Vec<String>,
    pub path_dependencies: Vec<PathBuf>,
    pub targets: Vec<PackageTarget>,
}
