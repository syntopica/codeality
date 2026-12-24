use std::path::Path;

use super::dev_debug_info::dev_debug_info;
use super::hook_suites::hook_suites;
use super::sqlite_memstatus::sqlite_memstatus;
use super::test_binaries::test_binaries;
use crate::config::BaselineConfig;
use crate::engine::print_lines::print_lines;
use crate::engine::read_workspace::read_workspace;
use crate::engine::workspace::Workspace;

/// Prints test-cost observations for the workspace `path` belongs
/// to, whichever of its directories that is. Observations
/// are advice, so this never fails the build.
pub fn run(path: &Path) -> anyhow::Result<()> {
    let Workspace { root, packages } = read_workspace(path)?;
    let cfg = BaselineConfig::load(&root)?;
    let manifest = std::fs::read_to_string(root.join("Cargo.toml"))?;
    let mut found = test_binaries(&packages, cfg.test_binaries_max);
    found.extend(dev_debug_info(&root, &manifest));
    found.extend(hook_suites(&root, packages.len() == 1)?);
    found.extend(sqlite_memstatus(&root));
    let total = format!("audit: {} observations", found.len());
    let observations = found.iter().map(ToString::to_string);
    Ok(print_lines(observations.chain([total]))?)
}
