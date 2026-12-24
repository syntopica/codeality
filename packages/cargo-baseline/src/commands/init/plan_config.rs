use std::path::Path;

use super::config_asset::ConfigAsset;
use super::find_config::find_config;
use super::{Disposition, PlannedFile, plan_asset};
use crate::engine::relative_path::relative_path;

/// A configuration file init writes when its tool has none. A second file
/// under another name, or below the one of a parent directory, would switch
/// the project's own policy off without a word, so the file in use is
/// reported and nothing is written. A member of `workspace` uses the file at
/// its root.
pub fn plan_config(
    project: &Path,
    workspace: Option<&Path>,
    asset: &ConfigAsset,
) -> anyhow::Result<PlannedFile> {
    let own = find_config(project, asset.names, asset.searches_parents)?;
    let project_root = project.canonicalize()?;
    let shared = || {
        let root = workspace?;
        let name = find_config(root, asset.names, false).ok()??;
        Some(relative_path(&project_root, &root.join(name)))
    };
    if let Some(path) = own.or_else(shared) {
        return Ok(PlannedFile {
            path,
            disposition: Disposition::Unchanged,
            detail: "exists".to_owned(),
            content: None,
        });
    }
    let name = asset.names.first().copied().unwrap_or_default();
    Ok(plan_asset(project, name, asset.content))
}
