use std::io::BufReader;
use std::path::Path;
use std::process::{Command, Stdio};
use std::time::Instant;

use anyhow::{Context, anyhow};

use super::slowest_tests::slowest_tests;

pub fn timed_nextest(root: &Path) -> anyhow::Result<bool> {
    let started = Instant::now();
    let mut child = Command::new("cargo")
        .args([
            "nextest",
            "run",
            "--workspace",
            "--ignore-default-filter",
            "--no-fail-fast",
            "--no-tests",
            "pass",
            "--message-format",
            "libtest-json",
        ])
        .env("NEXTEST_EXPERIMENTAL_LIBTEST_JSON", "1")
        .current_dir(root)
        .stdout(Stdio::piped())
        .spawn()
        .context("starting cargo nextest run")?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| anyhow!("missing nextest stdout"))?;
    let timings = slowest_tests(BufReader::new(stdout));
    let status = child.wait()?;
    println!(
        "nextest wall time: {:.3}s ({status})",
        started.elapsed().as_secs_f64()
    );
    for (name, time) in timings? {
        println!("slow test: {time:.3}s {name}");
    }
    Ok(status.success())
}
