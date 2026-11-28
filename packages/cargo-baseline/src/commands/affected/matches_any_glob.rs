use globset::GlobBuilder;

/// Whether `path` matches any of `patterns`. `*` stays inside one path
/// segment; `**` crosses segments.
pub fn matches_any_glob(patterns: &[String], path: &str) -> anyhow::Result<bool> {
    for pattern in patterns {
        let glob = GlobBuilder::new(pattern)
            .literal_separator(true)
            .build()
            .map_err(|err| anyhow::anyhow!("invalid glob `{pattern}`: {err}"))?;
        if glob.compile_matcher().is_match(path) {
            return Ok(true);
        }
    }
    Ok(false)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn globs(items: &[&str]) -> Vec<String> {
        items.iter().map(|s| (*s).to_owned()).collect()
    }

    #[test]
    fn double_star_crosses_segments_and_single_star_does_not() {
        assert!(matches_any_glob(&globs(&["migrations/**"]), "migrations/a/b.sql").unwrap());
        assert!(!matches_any_glob(&globs(&["sql/*.sql"]), "sql/a/b.sql").unwrap());
    }

    #[test]
    fn rejects_an_invalid_glob() {
        assert!(matches_any_glob(&globs(&["a{"]), "a").is_err());
    }
}
