use std::io::ErrorKind;
use std::path::Path;
use std::process::Command;

use anyhow::{Context, ensure};

/// Probe the executable Cargo discovers on PATH. An installed but broken
/// runner is a configuration error and should remain visible.
pub fn nextest_available(root: &Path) -> anyhow::Result<bool> {
    match Command::new("cargo-nextest")
        .args(["nextest", "--version"])
        .current_dir(root)
        .output()
    {
        Ok(probe) => {
            ensure!(
                probe.status.success(),
                "cargo-nextest --version failed: {}",
                String::from_utf8_lossy(&probe.stderr).trim()
            );
            Ok(true)
        }
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(false),
        Err(error) => Err(error).context("checking cargo-nextest on PATH"),
    }
}
