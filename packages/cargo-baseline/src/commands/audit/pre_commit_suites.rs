use super::runs_workspace_tests::runs_workspace_tests;
use serde_json::Value;

/// A pre-commit entry is argv, with args appended. When filenames are passed
/// they can filter the invocation, so only report unfiltered commands.
pub fn pre_commit_suites(config: &Value, default_is_whole: bool) -> Vec<String> {
    config["repos"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|repo| repo["hooks"].as_array().into_iter().flatten())
        .filter_map(|hook| {
            if hook["pass_filenames"].as_bool() != Some(false) {
                return None;
            }
            let mut args: Vec<_> = hook["entry"].as_str()?.split_whitespace().collect();
            args.extend(
                hook["args"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(Value::as_str),
            );
            runs_workspace_tests(&args, default_is_whole)
                .then(|| hook["id"].as_str().unwrap_or("pre-commit").to_owned())
        })
        .collect()
}
