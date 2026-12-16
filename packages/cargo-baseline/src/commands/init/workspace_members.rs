use std::fs;
use std::path::Path;

use toml::Table;

use super::{is_inside, repository_root};

/// Member directories of a workspace, relative to its root, with a trailing
/// `/*` expanded one level. Excluded directories, ones without a manifest and
/// ones outside the repository are left out.
pub fn workspace_members(root: &Path, manifest: &Table) -> Vec<String> {
    let list = |key: &str| -> Vec<String> {
        manifest
            .get("workspace")
            .and_then(|workspace| workspace.get(key))
            .and_then(|value| value.as_array())
            .map(|entries| {
                entries
                    .iter()
                    .filter_map(|entry| entry.as_str().map(str::to_owned))
                    .collect()
            })
            .unwrap_or_default()
    };
    let repository = root
        .canonicalize()
        .map(|root| repository_root(&root))
        .unwrap_or_default();
    let excluded = list("exclude");
    let mut members: Vec<String> = list("members")
        .into_iter()
        .flat_map(|member| match member.strip_suffix("/*") {
            None => vec![member],
            Some(parent) => fs::read_dir(root.join(parent))
                .into_iter()
                .flatten()
                .flatten()
                .map(|entry| format!("{parent}/{}", entry.file_name().to_string_lossy()))
                .collect(),
        })
        .filter(|member| !excluded.contains(member))
        .filter(|member| {
            let manifest = root.join(member).join("Cargo.toml");
            manifest.is_file() && is_inside(&repository, &manifest)
        })
        .collect();
    members.sort();
    members.dedup();
    members
}
