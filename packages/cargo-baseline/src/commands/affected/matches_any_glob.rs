use std::path::{Path, PathBuf};

use walkdir::{DirEntry, WalkDir};

use crate::config::build_glob;

/// Whether `file` matches any of `patterns`, which are relative to `root`.
///
/// Each leading `../` of a pattern goes one directory up from the root, and
/// only such a pattern sees files above it: `**/*.sql` is about this workspace
/// and not about the other projects of the repository.
///
/// Git reports a changed submodule as the one path of its directory and not
/// which of its files changed, so a directory matches when one of them does.
pub fn matches_any_glob(patterns: &[String], root: &Path, file: &Path) -> anyhow::Result<bool> {
    let mut changed = vec![file.to_path_buf()];
    if !patterns.is_empty() && file.is_dir() {
        let below = WalkDir::new(file).min_depth(1).into_iter();
        let below = below.filter_entry(|entry| entry.file_name() != ".git");
        changed.extend(below.filter_map(Result::ok).map(DirEntry::into_path));
    }
    for pattern in patterns {
        let mut rest = pattern.as_str();
        let mut base = Some(root);
        while let Some(shorter) = rest.strip_prefix("../") {
            rest = shorter;
            base = base.and_then(Path::parent);
        }
        let matcher = build_glob(rest)?.compile_matcher();
        let matches = |path: &PathBuf| {
            let local = base.and_then(|base| path.strip_prefix(base).ok());
            local.is_some_and(|local| matcher.is_match(local))
        };
        if changed.iter().any(matches) {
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
