use super::libtest_counts::LibtestCounts;

/// What one test binary left behind.
pub struct BinaryOutcome {
    pub passed: bool,
    pub counts: LibtestCounts,
    pub output: String,
    pub seconds: f64,
}
