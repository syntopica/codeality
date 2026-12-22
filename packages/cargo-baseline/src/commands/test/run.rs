use std::path::Path;
use std::time::Instant;

use anyhow::ensure;

use super::record_binaries::record_binaries;
use super::run_binaries::run_binaries;
use crate::commands::affected::{run_cargo_test, shared_build_args};
use crate::engine::doctest_args::doctest_args;
use crate::engine::read_workspace_packages::read_workspace_packages;

/// The tests of `cargo test --workspace`, with several test binaries running
/// at once instead of one after another. `extra` is build flags only.
pub fn run(root: &Path, jobs: Option<usize>, extra: &[String]) -> anyhow::Result<()> {
    ensure!(
        shared_build_args(extra),
        "`test` runs the whole workspace and takes build flags only (--release, \
         --features, --locked...); use `cargo test` to select tests"
    );
    let mut build = ["test", "--workspace", "--no-run", "--quiet"]
        .map(String::from)
        .to_vec();
    build.extend_from_slice(extra);
    ensure!(run_cargo_test(root, &build)?, "the tests did not compile");

    let started = Instant::now();
    let mut binaries = record_binaries(root, extra)?;
    // The longest binary should not start last. Size stands in for time.
    binaries.sort_by_cached_key(|binary| {
        std::cmp::Reverse(std::fs::metadata(binary.program()).map_or(0, |file| file.len()))
    });
    // Each binary already runs its tests on several threads.
    let cores = std::thread::available_parallelism().map_or(2, usize::from);
    let jobs = jobs.unwrap_or(cores / 2).max(1);
    let (counts, failed) = run_binaries(&binaries, jobs)?;
    println!(
        "{} test binaries, {jobs} at a time: {} passed; {} failed; {} ignored; {:.1}s",
        binaries.len(),
        counts.passed,
        counts.failed,
        counts.ignored,
        started.elapsed().as_secs_f64()
    );

    let mut docs = doctest_args(&read_workspace_packages(root)?, None);
    let docs_passed = docs.is_empty() || {
        docs.extend_from_slice(extra);
        run_cargo_test(root, &docs)?
    };
    ensure!(failed.is_empty(), "failed: {}", failed.join(", "));
    ensure!(docs_passed, "doctests failed");
    Ok(())
}
