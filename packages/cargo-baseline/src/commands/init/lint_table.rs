const LINTS: &str = include_str!("../../../assets/workspace-lints.toml");

/// The `[workspace.lints.*]` tables of the asset, without the instructions for
/// pasting them by hand that it opens with.
pub fn lint_table() -> &'static str {
    LINTS
        .find("\n[")
        .and_then(|start| LINTS.get(start..))
        .unwrap_or(LINTS)
}
