use std::collections::BTreeSet;

use super::locked_packages::locked_packages;
use super::manifest_package::manifest_package;
use super::patch_directories::patch_directories;
use super::traced_workspace::TracedWorkspace;
use crate::engine::read_workspace::read_workspace;
use crate::engine::workspace::Workspace;
use crate::engine::workspace_package::WorkspacePackage;

/// Follows the path dependencies that leave the workspace. `cargo metadata
/// --no-deps` names the directory of each and says nothing about what is in it.
pub fn trace_workspace(workspace: Workspace) -> TracedWorkspace {
    let Workspace { root, packages } = workspace;
    let mut queue = patch_directories(&root);
    queue.extend(packages.iter().flat_map(|p| p.path_dependencies.clone()));
    let mut seen: BTreeSet<_> = packages.iter().map(|p| p.dir.clone()).collect();
    let mut read: Vec<WorkspacePackage> = Vec::new();
    let mut traced = TracedWorkspace {
        locked: locked_packages(&root),
        root,
        members: packages,
        ..TracedWorkspace::default()
    };
    while let Some(named) = queue.pop() {
        let dir = std::fs::canonicalize(&named).unwrap_or(named);
        if !seen.insert(dir.clone()) {
            continue;
        }
        if !read.iter().any(|package| package.dir == dir) {
            // Cargo resolves what the crate inherits from its own workspace. It
            // refuses a crate that sits below a workspace which does not list
            // it, although it builds as a dependency; that one inherits nothing.
            match read_workspace(&dir) {
                Ok(theirs) => read.extend(theirs.packages),
                Err(_) => read.extend(manifest_package(&dir)),
            }
        }
        // A dependency without a manifest never gets here: Cargo refused the
        // workspace that names it.
        if let Some(package) = read.iter().find(|package| package.dir == dir) {
            queue.extend(package.path_dependencies.clone());
            traced.outside.push(package.clone());
        }
    }
    traced
}
