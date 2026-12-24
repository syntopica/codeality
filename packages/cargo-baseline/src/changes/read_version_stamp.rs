use std::collections::BTreeMap;
use std::io::ErrorKind;
use std::path::Path;

use anyhow::Context;

/// The versions recorded by earlier runs, empty when there is no file.
///
/// A file that is there and cannot be read is an error, not an empty stamp:
/// three tools share it, so one with git conflict markers still holds entries.
pub fn read_version_stamp(path: &Path) -> anyhow::Result<BTreeMap<String, String>> {
    let text = match std::fs::read_to_string(path) {
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(BTreeMap::new()),
        read => read.with_context(|| format!("cannot read {}", path.display()))?,
    };
    serde_json::from_str(&text).with_context(|| {
        format!(
            "{} is not a JSON object of versions and was left as it is; repair it (git conflict \
             markers are the usual cause) and run the check again",
            path.display()
        )
    })
}
