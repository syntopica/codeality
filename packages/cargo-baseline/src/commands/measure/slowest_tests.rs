use std::io::BufRead;

use anyhow::{Context, anyhow};
use serde_json::Value;

/// Retain at most ten completed test timings from the nextest event stream.
pub fn slowest_tests(input: impl BufRead) -> anyhow::Result<Vec<(String, f64)>> {
    let mut slowest: Vec<(String, f64)> = Vec::new();
    for line in input.lines() {
        let line = line?;
        let record: Value =
            serde_json::from_str(&line).context("invalid nextest libtest JSON event")?;
        if record["type"] != "test" || !matches!(record["event"].as_str(), Some("ok" | "failed")) {
            continue;
        }
        let name = record["name"]
            .as_str()
            .ok_or_else(|| anyhow!("nextest timing has no test name"))?;
        let seconds = record["exec_time"]
            .as_f64()
            .filter(|t| *t >= 0.0)
            .ok_or_else(|| anyhow!("nextest timing has no duration for {name}"))?;
        slowest.push((name.to_owned(), seconds));
        slowest.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
        slowest.truncate(10);
    }
    Ok(slowest)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn keeps_ten_completed_tests_with_greatest_durations() -> anyhow::Result<()> {
        let mut lines = String::from("{\"type\":\"suite\",\"event\":\"ok\",\"exec_time\":99}\n");
        for index in 0..15 {
            lines.push_str(&format!("{{\"type\":\"test\",\"event\":\"ok\",\"name\":\"case{index}\",\"exec_time\":{index}}}\n"));
        }
        let result = slowest_tests(lines.as_bytes())?;
        assert_eq!(result.len(), 10);
        assert_eq!(result[0].0, "case14");
        assert_eq!(result[9].0, "case5");
        assert!(slowest_tests("malformed".as_bytes()).is_err());
        Ok(())
    }
}
