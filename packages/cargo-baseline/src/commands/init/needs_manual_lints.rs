use std::path::Path;

use anyhow::Context;
use toml::{Table, Value};

use super::is_workspace;

const LINTS: &str = include_str!("../../../assets/workspace-lints.toml");

/// Whether a person has to paste the lint table: there is no Cargo.toml to
/// add it to, or the lint table that is there lacks some of its entries. A
/// level the project chose itself counts as present, and a crate that
/// inherits its lints has nothing to paste.
pub fn needs_manual_lints(project: &Path) -> anyhow::Result<bool> {
    let Ok(text) = std::fs::read_to_string(project.join("Cargo.toml")) else {
        return Ok(true);
    };
    let manifest: Table = text.parse().context("Cargo.toml is not valid TOML")?;
    let own = if is_workspace(&manifest) {
        manifest.get("workspace").and_then(|root| root.get("lints"))
    } else {
        manifest.get("lints")
    };
    // Without a table of its own the project gets the whole one from init.
    let Some(own) = own.filter(|own| own.get("workspace").is_none()) else {
        return Ok(false);
    };
    let shipped: Value = toml::from_str(LINTS)?;
    let groups = shipped
        .get("workspace")
        .and_then(|root| root.get("lints"))
        .and_then(Value::as_table);
    Ok(groups.into_iter().flatten().any(|(group, lints)| {
        let mut names = lints.as_table().into_iter().flat_map(Table::keys);
        names.any(|name| own.get(group).and_then(|own| own.get(name)).is_none())
    }))
}
