use serde_yaml_ng::Value;

use super::join_directory::join_directory;
use super::script_check_directories::script_check_directories;

/// The directories the steps below `node` of a workflow run
/// `cargo baseline check` on, see `script_check_directories`. The working
/// directory of a step replaces the one of its job, which replaces the one of
/// the workflow; `inherited` is the one that applies so far.
pub fn check_directories(node: &Value, inherited: Option<&str>) -> Vec<Option<String>> {
    match node {
        Value::Sequence(items) => items
            .iter()
            .flat_map(|item| check_directories(item, inherited))
            .collect(),
        Value::Mapping(entries) => {
            let defaults = node.get("defaults").and_then(|value| value.get("run"));
            let own = [Some(node), defaults]
                .into_iter()
                .flatten()
                .find_map(|place| place.get("working-directory")?.as_str());
            let directory = own.map_or_else(
                || inherited.map(str::to_owned),
                |own| join_directory(Some(""), own),
            );
            entries
                .iter()
                .flat_map(|(key, value)| match (key.as_str(), value.as_str()) {
                    (Some("run"), Some(script)) => {
                        script_check_directories(script, directory.clone())
                    }
                    (Some("name" | "run-name"), _) => Vec::new(),
                    // A command kept elsewhere, such as in a matrix.
                    (_, Some(text)) if text.contains("cargo baseline check") => vec![None],
                    _ => check_directories(value, directory.as_deref()),
                })
                .collect()
        }
        Value::String(text) if text.contains("cargo baseline check") => vec![None],
        _ => Vec::new(),
    }
}
