use std::path::{Path, PathBuf};

use crate::engine::join_module_path::join_module_path;

/// The directories the `[patch]` and `[replace]` tables of the root manifest
/// put behind a dependency.
pub fn patch_directories(root: &Path) -> Vec<PathBuf> {
    let manifest: toml::Table = std::fs::read_to_string(root.join("Cargo.toml"))
        .ok()
        .and_then(|text| toml::from_str(&text).ok())
        .unwrap_or_default();
    let table = |name| manifest.get(name).and_then(toml::Value::as_table);
    // `[patch]` has one table per registry, `[replace]` holds the entries.
    let patches = table("patch").into_iter().flat_map(toml::Table::values);
    patches
        .filter_map(toml::Value::as_table)
        .chain(table("replace"))
        .flat_map(toml::Table::values)
        .filter_map(|entry| entry.get("path")?.as_str())
        .map(|path| join_module_path(root, path))
        .collect()
}
