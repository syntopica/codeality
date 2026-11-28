use serde_json::Value;

/// The string items of a JSON array; anything else yields nothing.
pub fn string_list(value: &Value) -> Vec<String> {
    value
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|item| item.as_str().map(str::to_owned))
        .collect()
}
