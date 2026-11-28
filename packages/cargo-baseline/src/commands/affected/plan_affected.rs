use std::collections::BTreeSet;
use std::path::Path;

use super::affected_plan::AffectedPlan;
use super::changed_file::ChangedFile;
use super::mapped_packages::mapped_packages;
use super::owning_package::owning_package;
use super::widen_reason::widen_reason;
use super::with_dependents::with_dependents;
use crate::config::BaselineConfig;
use crate::engine::workspace_package::WorkspacePackage;

/// Decides between the whole workspace, the tests of the changed packages and
/// their reverse dependents, or nothing.
pub fn plan_affected(
    changed: &[ChangedFile],
    packages: &[WorkspacePackage],
    cfg: &BaselineConfig,
    root: &Path,
) -> anyhow::Result<AffectedPlan> {
    if let Some(reason) = widen_reason(changed, cfg, root)? {
        return Ok(AffectedPlan::Full { reason });
    }
    let mut seeds = BTreeSet::new();
    let mut ignored = Vec::new();
    for file in changed {
        match owning_package(&file.path, packages) {
            Some(package) => {
                seeds.insert(package.name.clone());
            }
            None => ignored.push(file.path.clone()),
        }
    }
    seeds.extend(mapped_packages(changed, packages, cfg, root)?);
    if seeds.is_empty() {
        return Ok(AffectedPlan::None { ignored });
    }
    let names = with_dependents(seeds, packages).into_iter().collect();
    Ok(AffectedPlan::Packages { names, ignored })
}

#[cfg(test)]
#[allow(clippy::unwrap_used, clippy::panic)]
mod tests {
    use std::path::PathBuf;

    use super::*;

    fn package(name: &str, deps: &[&str]) -> WorkspacePackage {
        WorkspacePackage {
            name: name.into(),
            dir: format!("/w/crates/{name}").into(),
            dependencies: deps.iter().map(|d| (*d).to_owned()).collect(),
            targets: Vec::new(),
        }
    }

    fn changed(path: &str) -> Vec<ChangedFile> {
        vec![ChangedFile {
            path: PathBuf::from(path),
            deleted: false,
        }]
    }

    fn plan(path: &str) -> AffectedPlan {
        let packages = [package("a", &[]), package("b", &["a"]), package("c", &[])];
        plan_affected(
            &changed(path),
            &packages,
            &BaselineConfig::default(),
            Path::new("/w"),
        )
        .unwrap()
    }

    #[test]
    fn a_change_selects_its_crate_and_the_crates_depending_on_it() {
        let AffectedPlan::Packages { names, .. } = plan("/w/crates/a/src/lib.rs") else {
            panic!("expected packages");
        };
        assert_eq!(names, vec!["a", "b"]);
    }

    #[test]
    fn a_leaf_change_selects_only_itself() {
        let AffectedPlan::Packages { names, .. } = plan("/w/crates/b/src/lib.rs") else {
            panic!("expected packages");
        };
        assert_eq!(names, vec!["b"]);
    }

    #[test]
    fn the_lockfile_widens_to_the_workspace() {
        assert!(matches!(plan("/w/Cargo.lock"), AffectedPlan::Full { .. }));
    }

    #[test]
    fn a_file_in_no_crate_selects_nothing_and_is_listed() {
        let AffectedPlan::None { ignored } = plan("/w/docs/a.md") else {
            panic!("expected none");
        };
        assert_eq!(ignored, vec![PathBuf::from("/w/docs/a.md")]);
    }
}
