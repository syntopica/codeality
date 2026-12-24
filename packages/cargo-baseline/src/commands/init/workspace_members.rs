use std::path::Path;

use super::{is_inside, repository_root};
use crate::engine::read_workspace_packages::read_workspace_packages;
use crate::engine::relative_path::relative_path;

/// Member directories of the workspace at `root`, relative to it, without the
/// root package itself. Cargo is asked for them, because its rules for
/// patterns, excludes and path dependencies decide which manifests may inherit
/// the lint table. Members outside the repository are left out.
pub fn workspace_members(root: &Path) -> anyhow::Result<Vec<String>> {
    let root = root.canonicalize()?;
    let repository = repository_root(&root);
    let mut members: Vec<String> = read_workspace_packages(&root)?
        .iter()
        .filter(|package| package.dir != root)
        .filter(|package| is_inside(&repository, &package.dir.join("Cargo.toml")))
        .map(|package| relative_path(&root, &package.dir))
        .collect();
    members.sort();
    members.dedup();
    Ok(members)
}
