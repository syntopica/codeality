use std::collections::BTreeSet;

use crate::engine::workspace_package::WorkspacePackage;

/// `seeds` plus every package that depends on one of them, directly or not.
pub fn with_dependents(seeds: BTreeSet<String>, packages: &[WorkspacePackage]) -> BTreeSet<String> {
    let mut reached = seeds;
    loop {
        let more: Vec<String> = packages
            .iter()
            .filter(|package| !reached.contains(&package.name))
            .filter(|package| package.dependencies.iter().any(|dep| reached.contains(dep)))
            .map(|package| package.name.clone())
            .collect();
        if more.is_empty() {
            return reached;
        }
        reached.extend(more);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn package(name: &str, deps: &[&str]) -> WorkspacePackage {
        WorkspacePackage {
            name: name.into(),
            dir: format!("/w/{name}").into(),
            dependencies: deps.iter().map(|d| (*d).to_owned()).collect(),
            targets: Vec::new(),
        }
    }

    #[test]
    fn follows_dependents_transitively_and_leaves_the_rest() {
        let packages = [
            package("a", &[]),
            package("b", &["a"]),
            package("c", &["b"]),
            package("d", &[]),
        ];
        let reached = with_dependents(BTreeSet::from(["b".to_owned()]), &packages);
        assert_eq!(reached, BTreeSet::from(["b".to_owned(), "c".to_owned()]));
    }
}
