use std::path::Path;

use anyhow::{Context, bail};

use super::parse_metadata::parse_metadata;
use super::workspace::Workspace;

/// The workspace that `dir` belongs to, from `cargo metadata --no-deps` (no
/// network, no dependency resolution). `dir` may be any directory inside it.
/// Directories are canonical so they compare with the paths the repository
/// reports.
pub fn read_workspace(dir: &Path) -> anyhow::Result<Workspace> {
    let out = std::process::Command::new("cargo")
        .args(["metadata", "--format-version", "1", "--no-deps"])
        .current_dir(dir)
        .output()
        .context("running cargo metadata")?;
    if !out.status.success() {
        bail!(
            "cargo metadata failed in {}: {}",
            dir.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    let mut workspace = parse_metadata(&String::from_utf8_lossy(&out.stdout))?;
    let packages = workspace
        .packages
        .iter_mut()
        .map(|package| &mut package.dir);
    for dir in packages.chain([&mut workspace.root]) {
        *dir = std::fs::canonicalize(&*dir).unwrap_or_else(|_| dir.clone());
    }
    Ok(workspace)
}
