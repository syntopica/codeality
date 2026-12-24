use std::path::Path;
use std::process::{Command, Stdio};

use anyhow::{Context, bail, ensure};

use super::recorded_binary::RecordedBinary;

/// Every test binary of the workspace, built, with the exact working directory
/// and environment `cargo test` starts it with. Cargo is asked rather than
/// imitated: this program stands in as its runner and only writes down each
/// call (`record_binary`). The environment travels over a pipe, not a file.
pub fn record_binaries(root: &Path, build_args: &[String]) -> anyhow::Result<Vec<RecordedBinary>> {
    let program = std::env::current_exe().context("finding this program")?;
    let program = program
        .to_str()
        .context("this program's path is not UTF-8")?;
    let runner = serde_json::to_string(&[program, "baseline", "record-test-binary", "--"])?;
    let out = Command::new("cargo")
        .args(["test", "--workspace", "--tests"])
        // The `Running` lines are counted below, so neither the caller's
        // environment nor its Cargo config may colour or silence them.
        .args(["--color", "never", "--config", "term.quiet=false"])
        .arg("--config")
        .arg(format!("target.\"cfg(all())\".runner={runner}"))
        .args(build_args)
        .current_dir(root)
        .stderr(Stdio::piped())
        .output()
        .context("listing the test binaries")?;
    if !out.status.success() {
        bail!(
            "cargo could not list the test binaries: {}",
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    let stdout = String::from_utf8_lossy(&out.stdout);
    let recorded: Result<Vec<RecordedBinary>, _> =
        stdout.lines().map(serde_json::from_str).collect();
    let recorded = recorded.context(
        "another test runner is configured for this target; use `cargo test --workspace`",
    )?;
    let announced = String::from_utf8_lossy(&out.stderr)
        .lines()
        .filter(|line| line.trim_start().starts_with("Running "))
        .count();
    ensure!(
        recorded.len() == announced,
        "cargo announced {announced} test binaries and {} were recorded",
        recorded.len()
    );
    Ok(recorded)
}
