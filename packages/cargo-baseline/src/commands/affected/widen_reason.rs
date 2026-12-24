use std::path::Path;

use super::ambient_widen_reason::ambient_widen_reason;
use super::changed_file::ChangedFile;
use super::matches_any_glob::matches_any_glob;
use crate::config::BaselineConfig;
use crate::engine::relative_path::relative_path;

/// Why these changes need the whole workspace, or None when the tests of the
/// changed packages and their dependents suffice: a file every test may depend
/// on without a dependency edge, a configured widen glob, or a deleted crate
/// manifest, which leaves no package to trace the dependents from.
pub fn widen_reason(
    changed: &[ChangedFile],
    cfg: &BaselineConfig,
    root: &Path,
) -> anyhow::Result<Option<String>> {
    for file in changed {
        if let Some(reason) = ambient_widen_reason(&file.path, root) {
            return Ok(Some(reason));
        }
        let local_text = relative_path(root, &file.path);
        if matches_any_glob(&cfg.affected_widen, root, &file.path)? {
            return Ok(Some(format!("{local_text} matches an affected_widen glob")));
        }
        let manifest = file.path.file_name().is_some_and(|n| n == "Cargo.toml");
        if file.deleted && manifest && file.path.starts_with(root) {
            return Ok(Some(format!(
                "{local_text} was deleted, so the crate it declared is no longer traceable"
            )));
        }
    }
    Ok(None)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::path::PathBuf;

    use super::*;

    fn file(path: &str, deleted: bool) -> ChangedFile {
        ChangedFile {
            path: PathBuf::from(path),
            deleted,
        }
    }

    #[test]
    fn configured_glob_widens() {
        let cfg = BaselineConfig {
            affected_widen: vec!["migrations/**".into()],
            ..BaselineConfig::default()
        };
        let reason = widen_reason(&[file("/w/migrations/1.sql", false)], &cfg, Path::new("/w"));
        assert!(reason.unwrap().unwrap().contains("affected_widen"));
    }

    #[test]
    fn deleted_member_manifest_widens() {
        let cfg = BaselineConfig::default();
        let changed = [file("/w/crates/a/Cargo.toml", true)];
        assert!(
            widen_reason(&changed, &cfg, Path::new("/w"))
                .unwrap()
                .is_some()
        );
    }

    #[test]
    fn plain_source_does_not_widen() {
        let cfg = BaselineConfig::default();
        let changed = [file("/w/crates/a/src/lib.rs", false)];
        assert!(
            widen_reason(&changed, &cfg, Path::new("/w"))
                .unwrap()
                .is_none()
        );
    }
}
