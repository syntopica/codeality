use std::collections::BTreeMap;
use std::path::Path;

/// The versions recorded by earlier runs, or None when nothing is recorded.
pub fn read_version_stamp(path: &Path) -> Option<BTreeMap<String, String>> {
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str(&text).ok()
}
