use std::path::Path;

use toml::Table;

use super::kept_manifest::kept_manifest;
use super::lint_table::lint_table;
use super::merge_lints::merge_lints;
use super::read_manifest::read_manifest;
use super::{Disposition, PlannedFile};
use crate::engine::relative_path::relative_path;

/// The Cargo.toml of a crate that is no workspace root, with `text` that says
/// `manifest`. A member of `workspace` inherits the lint table of that root,
/// because a copy would drift and `check` reports it. Any other crate, and a
/// member whose root has no table, gets the table itself.
pub fn plan_crate_manifest(
    project: &Path,
    workspace: Option<&Path>,
    text: &str,
    manifest: &Table,
) -> anyhow::Result<PlannedFile> {
    let path = "Cargo.toml".to_owned();
    if manifest.contains_key("lints") {
        return Ok(kept_manifest(path));
    }
    let root = workspace.map(read_manifest).transpose()?.flatten();
    let shared = root
        .as_ref()
        .and_then(|(_, root)| root.get("workspace")?.get("lints"));
    if shared.is_some() {
        return Ok(merge_lints(path, text, "\n[lints]\nworkspace = true\n"));
    }
    let own = lint_table().replace("[workspace.lints.", "[lints.");
    let mut planned = merge_lints(path, text, &own);
    if let Some(workspace) = workspace.filter(|_| planned.disposition == Disposition::Merge) {
        planned.detail = format!(
            "adds the lint table to this member only; run init in {} instead to share one",
            relative_path(&project.canonicalize()?, workspace)
        );
    }
    Ok(planned)
}
