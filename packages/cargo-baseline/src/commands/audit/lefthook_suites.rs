use super::script_runs_suite::script_runs_suite;
use serde_json::Value;

/// Lefthook v1 named commands and v2 jobs, including grouped jobs.
pub fn lefthook_suites(node: &Value, default_is_whole: bool) -> bool {
    node.get("run")
        .and_then(Value::as_str)
        .is_some_and(|s| script_runs_suite(s, default_is_whole))
        || node
            .get("commands")
            .and_then(Value::as_object)
            .is_some_and(|commands| {
                commands
                    .values()
                    .any(|s| lefthook_suites(s, default_is_whole))
            })
        || node
            .get("jobs")
            .and_then(Value::as_array)
            .is_some_and(|jobs| jobs.iter().any(|s| lefthook_suites(s, default_is_whole)))
        || node
            .get("group")
            .is_some_and(|s| lefthook_suites(s, default_is_whole))
}
