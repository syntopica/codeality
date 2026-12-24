use std::path::Path;

use super::affected_closing::affected_closing;
use super::affected_headline::affected_headline;
use super::plan_affected::plan_affected;
use super::read_changed_files::read_changed_files;
use super::run_selected_tests::run_selected_tests;
use crate::config::BaselineConfig;
use crate::engine::print_lines::print_lines;
use crate::engine::read_workspace::read_workspace;
use crate::engine::workspace::Workspace;

/// Runs the tests the changes since `base` reach. With `plan_only` it prints
/// the plan and runs nothing. Exits 1 when a test fails. `path` may be any
/// directory of the workspace: the lockfile, the globs and `baseline.toml` are
/// always those of its root.
pub fn run(path: &Path, base: &str, plan_only: bool, extra: &[String]) -> anyhow::Result<()> {
    let Workspace { root, packages } = read_workspace(path)?;
    let cfg = BaselineConfig::load(&root)?;
    let changed = read_changed_files(&root, base)?;
    let plan = plan_affected(&changed, &packages, &cfg, &root)?;
    print_lines([affected_headline(&plan)])?;
    let passed = plan_only || run_selected_tests(&root, &plan, &packages, extra)?;
    if plan_only {
        print_lines(["affected: plan only, no test ran"])?;
    } else {
        print_lines([affected_closing(&plan)])?;
    }
    if !passed {
        std::process::exit(1);
    }
    Ok(())
}
