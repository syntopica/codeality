use crate::engine::diagnostic::Diagnostic;
use crate::engine::severity::Severity;
use std::path::Path;

pub fn hook_suite_observation(path: &Path, hook: &str) -> Diagnostic {
    Diagnostic {
        path: path.to_owned(),
        line: 1,
        rule: "hook-runs-suite",
        severity: Severity::Observation,
        message: format!(
            "{hook} runs the whole workspace test suite; use cargo baseline affected for hook feedback and keep the full suite in CI"
        ),
    }
}
