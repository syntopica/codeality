use serde::Deserialize;

/// A dependency no `cargo metadata` edge expresses: when a changed file
/// matches `when`, the tests of the packages in `to` run too.
#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct AffectedMapEntry {
    pub when: String,
    pub to: Vec<String>,
}
