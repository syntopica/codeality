use std::path::Path;

use anyhow::{Context, bail};

use super::parse_metadata::parse_metadata;
use super::workspace_package::WorkspacePackage;

/// The members of the workspace rooted at `root`, from `cargo metadata
/// --no-deps` (no network, no dependency resolution). Directories are
/// canonical so they compare with the paths the repository reports.
pub fn read_workspace_packages(root: &Path) -> anyhow::Result<Vec<WorkspacePackage>> {
    let out = std::process::Command::new("cargo")
        .args(["metadata", "--format-version", "1", "--no-deps"])
        .current_dir(root)
        .output()
        .context("running cargo metadata")?;
    if !out.status.success() {
        bail!(
            "cargo metadata failed in {}: {}",
            root.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    let mut packages = parse_metadata(&String::from_utf8_lossy(&out.stdout))?;
    for package in &mut packages {
        package.dir = std::fs::canonicalize(&package.dir).unwrap_or_else(|_| package.dir.clone());
    }
    Ok(packages)
}
