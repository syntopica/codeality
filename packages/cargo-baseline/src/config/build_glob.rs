use globset::{Glob, GlobBuilder};

/// The glob of one `baseline.toml` pattern. `*` stays inside one path segment;
/// `**` crosses segments.
pub fn build_glob(pattern: &str) -> anyhow::Result<Glob> {
    GlobBuilder::new(pattern)
        .literal_separator(true)
        .build()
        .map_err(|err| anyhow::anyhow!("invalid glob `{pattern}`: {err}"))
}
