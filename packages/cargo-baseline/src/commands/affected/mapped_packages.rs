use std::collections::BTreeSet;
use std::path::Path;

use anyhow::bail;

use super::changed_file::ChangedFile;
use super::matches_any_glob::matches_any_glob;
use crate::config::BaselineConfig;
use crate::engine::workspace_package::WorkspacePackage;

/// The packages named by `affected_map` entries whose `when` glob matches a
/// changed file. A name that is no workspace package is a configuration error.
pub fn mapped_packages(
    changed: &[ChangedFile],
    packages: &[WorkspacePackage],
    cfg: &BaselineConfig,
    root: &Path,
) -> anyhow::Result<BTreeSet<String>> {
    let mut mapped = BTreeSet::new();
    for entry in &cfg.affected_map {
        for name in &entry.to {
            if !packages.iter().any(|package| &package.name == name) {
                bail!("affected_map: `{name}` is not a package of this workspace");
            }
        }
        for file in changed {
            let Ok(local) = file.path.strip_prefix(root) else {
                continue;
            };
            let when = std::slice::from_ref(&entry.when);
            if matches_any_glob(when, &local.to_string_lossy())? {
                mapped.extend(entry.to.iter().cloned());
            }
        }
    }
    Ok(mapped)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::path::PathBuf;

    use super::*;
    use crate::config::affected_map_entry::AffectedMapEntry;

    fn setup() -> (Vec<WorkspacePackage>, BaselineConfig) {
        let packages = vec![WorkspacePackage {
            name: "db".into(),
            dir: "/w/db".into(),
            dependencies: Vec::new(),
            targets: Vec::new(),
        }];
        let cfg = BaselineConfig {
            affected_map: vec![AffectedMapEntry {
                when: "sql/**".into(),
                to: vec!["db".into()],
            }],
            ..BaselineConfig::default()
        };
        (packages, cfg)
    }

    fn changed(path: &str) -> Vec<ChangedFile> {
        vec![ChangedFile {
            path: PathBuf::from(path),
            deleted: false,
        }]
    }

    #[test]
    fn a_matching_file_selects_the_mapped_package() {
        let (packages, cfg) = setup();
        let got = mapped_packages(&changed("/w/sql/q.sql"), &packages, &cfg, Path::new("/w"));
        assert_eq!(got.unwrap(), BTreeSet::from(["db".to_owned()]));
    }

    #[test]
    fn a_non_matching_file_selects_nothing() {
        let (packages, cfg) = setup();
        let got = mapped_packages(&changed("/w/src/a.rs"), &packages, &cfg, Path::new("/w"));
        assert!(got.unwrap().is_empty());
    }

    #[test]
    fn an_unknown_package_name_is_an_error() {
        let (_, cfg) = setup();
        assert!(mapped_packages(&[], &[], &cfg, Path::new("/w")).is_err());
    }
}
