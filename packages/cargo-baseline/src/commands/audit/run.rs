use std::path::Path;

use super::dev_debug_info::dev_debug_info;
use super::test_binaries::test_binaries;
use crate::config::BaselineConfig;
use crate::engine::read_workspace_packages::read_workspace_packages;

/// Prints test-cost observations for the workspace at `path`. Observations
/// are advice, so this never fails the build.
pub fn run(path: &Path) -> anyhow::Result<()> {
    let root = std::fs::canonicalize(path)?;
    let cfg = BaselineConfig::load(&root)?;
    let packages = read_workspace_packages(&root)?;
    let manifest = std::fs::read_to_string(root.join("Cargo.toml"))?;
    let mut found = test_binaries(&packages, cfg.test_binaries_max);
    found.extend(dev_debug_info(&root, &manifest));
    for observation in &found {
        println!("{observation}");
    }
    println!("audit: {} observations", found.len());
    Ok(())
}
