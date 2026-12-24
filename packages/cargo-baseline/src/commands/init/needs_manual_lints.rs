use std::path::Path;

use toml::{Table, Value};

use super::read_manifest::read_manifest;
use super::{Disposition, PlannedFile, is_workspace};

const LINTS: &str = include_str!("../../../assets/workspace-lints.toml");

/// Whether a person has to paste the lint table: there is no Cargo.toml to
/// add it to, `manifests`, the plan for them, could not add it, or the lint
/// table that is there lacks some of its entries. A
/// level the project chose itself counts as present, and a crate that
/// inherits its lints has nothing to paste.
pub fn needs_manual_lints(project: &Path, manifests: &[PlannedFile]) -> anyhow::Result<bool> {
    let Some((_, manifest)) = read_manifest(project)? else {
        return Ok(true);
    };
    let own = if is_workspace(&manifest) {
        manifest.get("workspace").and_then(|root| root.get("lints"))
    } else {
        manifest.get("lints")
    };
    let Some(own) = own else {
        let added = |file: &PlannedFile| file.disposition == Disposition::Merge;
        return Ok(!manifests.first().is_some_and(added));
    };
    if own.get("workspace").is_some() {
        return Ok(false);
    }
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
