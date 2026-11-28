use std::path::Path;

use super::affected_closing::affected_closing;
use super::affected_headline::affected_headline;
use super::cargo_test_args::cargo_test_args;
use super::plan_affected::plan_affected;
use super::read_changed_files::read_changed_files;
use super::run_cargo_test::run_cargo_test;
use crate::config::BaselineConfig;
use crate::engine::read_workspace_packages::read_workspace_packages;

/// Runs the tests the changes since `base` reach. With `plan_only` it prints
/// the plan and runs nothing. Exits 1 when a test fails.
pub fn run(path: &Path, base: &str, plan_only: bool, extra: &[String]) -> anyhow::Result<()> {
    let root = std::fs::canonicalize(path)?;
    let cfg = BaselineConfig::load(&root)?;
    let packages = read_workspace_packages(&root)?;
    let changed = read_changed_files(&root, base)?;
    let plan = plan_affected(&changed, &packages, &cfg, &root)?;
    println!("{}", affected_headline(&plan));
    let passed = match cargo_test_args(&plan, extra) {
        Some(args) if !plan_only => run_cargo_test(&root, &args)?,
        _ => true,
    };
    if plan_only {
        println!("affected: plan only, no test ran");
    } else {
        println!("{}", affected_closing(&plan));
    }
    if !passed {
        std::process::exit(1);
    }
    Ok(())
}
