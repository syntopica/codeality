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
    let canonical = |dir: &Path| std::fs::canonicalize(dir).unwrap_or_else(|_| dir.to_path_buf());
    workspace.root = canonical(&workspace.root);
    for package in &mut workspace.packages {
        let dir = canonical(&package.dir);
        let named = std::mem::replace(&mut package.dir, dir);
        // A target keeps its place in the package. Its own links stay as they
        // are: resolved, a linked `src` would seem to lie somewhere else.
        for target in &mut package.targets {
            if let Ok(local) = target.src_path.strip_prefix(&named) {
                target.src_path = package.dir.join(local);
            }
        }
    }
    Ok(workspace)
}
