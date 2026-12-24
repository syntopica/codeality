use std::path::{Path, PathBuf};

use super::check_crate::check_crate;
use super::configuration_dir::configuration_dir;
use super::crate_targets::crate_targets;
use super::lints_scope::lints_scope;
use super::partition_by_severity::partition_by_severity;
use super::print_diagnostics::print_diagnostics;
use super::select_crate_roots::select_crate_roots;
use super::warn_unread_configurations::warn_unread_configurations;
use crate::config::BaselineConfig;
use crate::engine::crate_info::CrateInfo;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::read_workspace::read_workspace;
use crate::rules::check_lints_inheritance::check_lints_inheritance;

/// Checks the crate or workspace at `path` and exits 1 when a rule fires.
pub fn run(path: &Path) -> anyhow::Result<()> {
    let info = CrateInfo::load(path)?;
    let workspace = read_workspace(path)?;
    let configured_in = configuration_dir(path, &workspace);
    crate::changes::announce_upgrade(&configured_in);
    let cfg = BaselineConfig::load(&configured_in)?;

    let roots: Vec<PathBuf> = select_crate_roots(&info);
    warn_unread_configurations(path, &roots);

    let mut diagnostics: Vec<Diagnostic> = roots
        .iter()
        .flat_map(|root| check_crate(root, &crate_targets(root, &workspace), &cfg))
        .collect();
    // The one rule that reads the workspace and not a file, so `run_rules`
    // does not see it.
    if !cfg
        .disabled_rules
        .iter()
        .any(|name| name == "lints-inheritance")
    {
        diagnostics.extend(check_lints_inheritance(&lints_scope(info, &configured_in)?));
    }

    let (errors, tips) = partition_by_severity(diagnostics);
    print_diagnostics(&errors, &tips)?;

    if !errors.is_empty() {
        std::process::exit(1);
    }
    Ok(())
}
