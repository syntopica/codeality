use std::io::ErrorKind;
use std::path::Path;

use anyhow::Context;
use toml::Table;

/// The text of the Cargo.toml in `directory` and what it says, or nothing when
/// there is none. One that cannot be read is an error, so that init does not
/// take the project for one without a manifest.
pub fn read_manifest(directory: &Path) -> anyhow::Result<Option<(String, Table)>> {
    let path = directory.join("Cargo.toml");
    let text = match std::fs::read_to_string(&path) {
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(None),
        text => text.with_context(|| format!("cannot read {}", path.display()))?,
    };
    let manifest = text
        .parse()
        .with_context(|| format!("{} is not valid TOML", path.display()))?;
    Ok(Some((text, manifest)))
}
