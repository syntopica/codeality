use std::collections::BTreeMap;
use std::path::Path;

/// Records `name: version`, keeping the entries other tools wrote.
pub fn write_version_stamp(
    path: &Path,
    mut stamp: BTreeMap<String, String>,
    name: &str,
    version: &str,
) -> anyhow::Result<()> {
    stamp.insert(name.to_string(), version.to_string());
    let mut text = serde_json::to_string_pretty(&stamp)?;
    text.push('\n');
    std::fs::write(path, text)?;
    Ok(())
}
