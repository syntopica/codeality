use toml::Table;

/// Whether a manifest is the root of a workspace.
pub fn is_workspace(manifest: &Table) -> bool {
    manifest.get("workspace").is_some()
}
