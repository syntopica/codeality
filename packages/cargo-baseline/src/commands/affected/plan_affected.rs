use std::collections::BTreeSet;

use super::affected_plan::AffectedPlan;
use super::changed_file::ChangedFile;
use super::mapped_packages::mapped_packages;
use super::packages_at::packages_at;
use super::traced_workspace::TracedWorkspace;
use super::widen_reason::widen_reason;
use super::with_dependents::with_dependents;
use crate::config::BaselineConfig;

/// Decides between the whole workspace, the tests of the changed packages and
/// their reverse dependents, or nothing.
pub fn plan_affected(
    changed: &[ChangedFile],
    traced: &TracedWorkspace,
    cfg: &BaselineConfig,
) -> anyhow::Result<AffectedPlan> {
    if let Some(reason) = widen_reason(changed, cfg, &traced.root)? {
        return Ok(AffectedPlan::Full { reason });
    }
    let mut seeds = mapped_packages(changed, &traced.members, cfg, &traced.root)?;
    let mut ignored = Vec::new();
    for file in changed {
        let packages = packages_at(&file.path, traced);
        if packages.is_empty() {
            ignored.push(file.path.clone());
        }
        seeds.extend(packages);
    }
    // The tests of a crate outside the workspace are not this workspace's.
    let members: BTreeSet<_> = traced.members.iter().map(|p| p.name.clone()).collect();
    let reached = with_dependents(seeds, traced);
    let names: Vec<_> = reached.intersection(&members).cloned().collect();
    if names.is_empty() {
        return Ok(AffectedPlan::None { ignored });
    }
    Ok(AffectedPlan::Packages { names, ignored })
}

#[cfg(test)]
#[allow(clippy::unwrap_used, clippy::panic)]
mod tests {
    use std::path::PathBuf;

    use super::*;
    use crate::engine::workspace_package::WorkspacePackage;

    fn package(name: &str, deps: &[&str]) -> WorkspacePackage {
        WorkspacePackage {
            name: name.into(),
            dir: format!("/w/crates/{name}").into(),
            dependencies: deps.iter().map(|d| (*d).to_owned()).collect(),
            path_dependencies: Vec::new(),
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
        let traced = TracedWorkspace {
            root: "/w".into(),
            members: vec![package("a", &[]), package("b", &["a"]), package("c", &[])],
            ..TracedWorkspace::default()
        };
        plan_affected(&changed(path), &traced, &BaselineConfig::default()).unwrap()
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
