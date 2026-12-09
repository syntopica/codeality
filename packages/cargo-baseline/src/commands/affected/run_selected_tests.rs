use std::path::Path;

use super::affected_plan::AffectedPlan;
use super::cargo_test_args::cargo_test_args;
use super::run_cargo_test::run_cargo_test;
use super::shared_build_args::shared_build_args;
use crate::engine::doctest_args::doctest_args;
use crate::engine::nextest_available::nextest_available;
use crate::engine::workspace_package::WorkspacePackage;

pub fn run_selected_tests(
    root: &Path,
    plan: &AffectedPlan,
    packages: &[WorkspacePackage],
    extra: &[String],
) -> anyhow::Result<bool> {
    let Some(mut args) = cargo_test_args(plan, extra) else {
        return Ok(true);
    };
    // Cargo accepts arbitrary cargo-test and libtest flags here. Preserve
    // their semantics instead of translating them into a different runner.
    if !shared_build_args(extra) || !nextest_available(root)? {
        return run_cargo_test(root, &args);
    }
    args.splice(
        ..1,
        [
            "nextest",
            "run",
            "--ignore-default-filter",
            "--no-tests",
            "pass",
        ]
        .map(String::from),
    );
    if !run_cargo_test(root, &args)? {
        return Ok(false);
    }
    let names = match plan {
        AffectedPlan::Packages { names, .. } => Some(names.as_slice()),
        _ => None,
    };
    let mut docs = doctest_args(packages, names);
    if docs.is_empty() {
        return Ok(true);
    }
    docs.extend_from_slice(extra);
    run_cargo_test(root, &docs)
}
