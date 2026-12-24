use std::path::Path;

use crate::config::build_glob;

/// Whether `file` matches any of `patterns`, which are relative to `root`.
///
/// Each leading `../` of a pattern goes one directory up from the root, and
/// only such a pattern sees files above it: `**/*.sql` is about this workspace
/// and not about the other projects of the repository.
pub fn matches_any_glob(patterns: &[String], root: &Path, file: &Path) -> anyhow::Result<bool> {
    for pattern in patterns {
        let mut rest = pattern.as_str();
        let mut base = Some(root);
        while let Some(shorter) = rest.strip_prefix("../") {
            rest = shorter;
            base = base.and_then(Path::parent);
        }
        let matcher = build_glob(rest)?.compile_matcher();
        let local = base.and_then(|base| file.strip_prefix(base).ok());
        if local.is_some_and(|local| matcher.is_match(local)) {
            return Ok(true);
        }
    }
    Ok(false)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn matches(pattern: &str, file: &str) -> bool {
        matches_any_glob(&[pattern.to_owned()], Path::new("/r/app"), Path::new(file)).unwrap()
    }

    #[test]
    fn double_star_crosses_segments_and_single_star_does_not() {
        assert!(matches("migrations/**", "/r/app/migrations/a/b.sql"));
        assert!(!matches("sql/*.sql", "/r/app/sql/a/b.sql"));
    }

    #[test]
    fn only_a_pattern_that_goes_up_sees_files_above_the_root() {
        assert!(matches("../proto/**", "/r/proto/v1/a.proto"));
        assert!(!matches("**/*.proto", "/r/proto/v1/a.proto"));
        assert!(!matches("proto/**", "/r/proto/v1/a.proto"));
    }

    #[test]
    fn a_pattern_goes_up_exactly_as_far_as_it_says() {
        assert!(matches("../../other/**", "/other/a"));
        assert!(!matches("../**", "/other/a"));
        assert!(!matches("../../../**", "/other/a"));
        // The way up may lead back into the workspace.
        assert!(matches("../*/sql/**", "/r/app/sql/a.sql"));
    }

    #[test]
    fn rejects_an_invalid_glob() {
        let invalid = ["a{".to_owned()];
        assert!(matches_any_glob(&invalid, Path::new("/r"), Path::new("/r/a")).is_err());
    }
}
