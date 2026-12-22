use std::process::{Command, Stdio};
use std::time::Instant;

use anyhow::Context;

use super::binary_outcome::BinaryOutcome;
use super::libtest_counts::LibtestCounts;
use super::recorded_binary::RecordedBinary;

/// Run `binary` the way Cargo would have and keep its output.
pub fn run_binary(binary: &RecordedBinary) -> anyhow::Result<BinaryOutcome> {
    let started = Instant::now();
    let out = Command::new(binary.program())
        .args(binary.argv.iter().skip(1))
        .current_dir(&binary.dir)
        .env_clear()
        .envs(binary.env.iter().map(|(key, value)| (key, value)))
        .stdin(Stdio::null())
        .output()
        .with_context(|| format!("starting {}", binary.program()))?;
    let mut output = String::from_utf8_lossy(&out.stdout).into_owned();
    let counts = LibtestCounts::parse(&output);
    output.push_str(&String::from_utf8_lossy(&out.stderr));
    if !out.status.success() {
        output.push_str(&format!("{}\n", out.status));
    }
    Ok(BinaryOutcome {
        passed: out.status.success(),
        counts,
        output,
        seconds: started.elapsed().as_secs_f64(),
    })
}
