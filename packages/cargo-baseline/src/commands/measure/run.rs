use std::path::Path;
use std::process::Command;
use std::time::Instant;

use super::timed_nextest::timed_nextest;
use crate::engine::doctest_args::doctest_args;
use crate::engine::nextest_available::nextest_available;
use crate::engine::read_workspace_packages::read_workspace_packages;
use anyhow::{Context, ensure};

pub fn run(root: &Path) -> anyhow::Result<()> {
    ensure!(
        nextest_available(root)?,
        "measure needs cargo-nextest on PATH"
    );
    let packages = read_workspace_packages(root)?;
    let passed = timed_nextest(root)?;
    let args = doctest_args(&packages, None);
    if args.is_empty() {
        println!("doctests: no enabled targets");
    } else {
        let started = Instant::now();
        let status = Command::new("cargo")
            .args(args)
            .current_dir(root)
            .status()
            .context("running workspace doctests")?;
        println!(
            "doctest wall time: {:.3}s ({status})",
            started.elapsed().as_secs_f64()
        );
        ensure!(status.success(), "doctests failed");
    }
    ensure!(passed, "cargo nextest run failed");
    Ok(())
}
