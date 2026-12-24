use std::process::{Command, Stdio};
use std::time::Instant;

use anyhow::Context;

use super::binary_outcome::BinaryOutcome;
use super::libtest_counts::LibtestCounts;
use super::output_file::OutputFile;
use super::recorded_binary::RecordedBinary;

/// Run `binary` the way Cargo would have and keep its output. It is over when
/// the binary itself ends, whatever processes its tests leave running.
pub fn run_binary(binary: &RecordedBinary) -> anyhow::Result<BinaryOutcome> {
    let started = Instant::now();
    let mut stdout = OutputFile::new().context("creating a file for the output")?;
    let mut stderr = OutputFile::new().context("creating a file for the output")?;
    let status = Command::new(binary.program())
        .args(binary.argv.iter().skip(1))
        .current_dir(&binary.dir)
        .env_clear()
        .envs(binary.env.iter().map(|(key, value)| (key, value)))
        .stdin(Stdio::null())
        .stdout(stdout.writer()?)
        .stderr(stderr.writer()?)
        .status()
        .with_context(|| format!("starting {}", binary.program()))?;
    let seconds = started.elapsed().as_secs_f64();
    let mut output = stdout.text()?;
    let counts = LibtestCounts::parse(&output);
    output.push_str(&stderr.text()?);
    if !status.success() {
        output.push_str(&format!("{}\n", status));
    }
    Ok(BinaryOutcome {
        passed: status.success(),
        counts,
        output,
        seconds,
    })
}
