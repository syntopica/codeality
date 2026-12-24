use anyhow::Context;

use super::baseline_config::BaselineConfig;
use super::build_glob::build_glob;

/// Fails on a glob that cannot be built, whether or not a changed file would
/// ever be compared with it.
pub fn check_affected_globs(cfg: &BaselineConfig) -> anyhow::Result<()> {
    for pattern in &cfg.affected_widen {
        build_glob(pattern).context("affected_widen")?;
    }
    for entry in &cfg.affected_map {
        build_glob(&entry.when).context("affected_map")?;
    }
    Ok(())
}
