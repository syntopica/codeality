use std::path::Path;

use super::config_asset::ConfigAsset;
use super::find_config::find_config;
use super::{Disposition, PlannedFile, plan_asset};

/// A configuration file init writes when its tool has none. A second file
/// under another name, or below the one of a parent directory, would switch
/// the project's own policy off without a word, so the file in use is
/// reported and nothing is written.
pub fn plan_config(project: &Path, asset: &ConfigAsset) -> anyhow::Result<PlannedFile> {
    if let Some(path) = find_config(project, asset.names, asset.searches_parents)? {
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
