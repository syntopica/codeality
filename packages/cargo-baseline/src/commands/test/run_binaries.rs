use std::sync::Mutex;

use anyhow::anyhow;

use super::libtest_counts::LibtestCounts;
use super::recorded_binary::RecordedBinary;
use super::run_binary::run_binary;

/// Run every binary, `jobs` at a time. Each one reports a line as it ends, and
/// its whole output when it failed; a failure does not stop the others.
/// Returns the added-up counts and the names that failed.
pub fn run_binaries(
    binaries: &[RecordedBinary],
    jobs: usize,
) -> anyhow::Result<(LibtestCounts, Vec<String>)> {
    let queue = Mutex::new(binaries.iter());
    let results = Mutex::new((LibtestCounts::default(), Vec::new()));
    let worker = || -> anyhow::Result<()> {
        loop {
            let next = queue.lock().map_err(|_| anyhow!("a worker died"))?.next();
            let Some(binary) = next else {
                return Ok(());
            };
            let outcome = run_binary(binary)?;
            let name = binary.name();
            let mut results = results.lock().map_err(|_| anyhow!("a worker died"))?;
            results.0.add(outcome.counts);
            if outcome.passed {
                println!(
                    "ok   {:>6.1}s {name} ({} passed)",
                    outcome.seconds, outcome.counts.passed
                );
            } else {
                println!("FAIL {:>6.1}s {name}\n{}", outcome.seconds, outcome.output);
                results.1.push(name);
            }
        }
    };
    std::thread::scope(|scope| {
        let workers: Vec<_> = (0..jobs.max(1)).map(|_| scope.spawn(worker)).collect();
        workers.into_iter().try_for_each(|worker| {
            worker
                .join()
                .unwrap_or_else(|_| Err(anyhow!("a worker died")))
        })
    })?;
    results.into_inner().map_err(|_| anyhow!("a worker died"))
}
