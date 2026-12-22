/// Passed, failed and ignored tests, added up over libtest's `test result:`
/// lines. A harness that prints none counts nothing.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct LibtestCounts {
    pub passed: u64,
    pub failed: u64,
    pub ignored: u64,
}

impl LibtestCounts {
    pub fn parse(output: &str) -> Self {
        let mut counts = Self::default();
        for line in output
            .lines()
            .filter_map(|l| l.strip_prefix("test result: "))
        {
            let mut words = line.split_whitespace().peekable();
            while let Some(word) = words.next() {
                let Ok(count) = word.parse::<u64>() else {
                    continue;
                };
                match words.peek().map(|kind| kind.trim_end_matches(';')) {
                    Some("passed") => counts.passed += count,
                    Some("failed") => counts.failed += count,
                    Some("ignored") => counts.ignored += count,
                    _ => {}
                }
            }
        }
        counts
    }

    pub fn add(&mut self, other: Self) {
        self.passed += other.passed;
        self.failed += other.failed;
        self.ignored += other.ignored;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_up_every_result_line_and_nothing_else() {
        let output = "running 9 tests\n9 passed\n\
            test result: ok. 12 passed; 0 failed; 3 ignored; 0 measured; 4 filtered out; finished in 1.11s\n\
            test result: FAILED. 1 passed; 2 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.96s\n";
        let mut counts = LibtestCounts::parse(output);
        let expected = LibtestCounts {
            passed: 13,
            failed: 2,
            ignored: 3,
        };
        assert_eq!(counts, expected);
        counts.add(expected);
        assert_eq!(counts.passed, 26);
    }
}
