/// A configuration file init ships, with every name its tool accepts.
pub struct ConfigAsset {
    /// The name init writes, then the other names the tool reads.
    pub names: &'static [&'static str],
    /// Whether the tool looks in the parent directories as well, so a file
    /// written in a nested crate would hide the one of the repository.
    pub searches_parents: bool,
    pub content: &'static str,
}
