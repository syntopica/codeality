use std::collections::BTreeSet;

use super::traced_workspace::TracedWorkspace;

/// `seeds` plus every package that depends on one of them, directly or not.
/// Packages are told apart by name only: two of one name in different versions
/// count as one, which selects a test too many and never one too few.
pub fn with_dependents(seeds: BTreeSet<String>, traced: &TracedWorkspace) -> BTreeSet<String> {
    let packages = traced.members.iter().chain(&traced.outside);
    let edges: Vec<(&String, &Vec<String>)> = packages
        .map(|package| (&package.name, &package.dependencies))
        .chain(traced.locked.iter().map(|(name, names)| (name, names)))
        .collect();
    let mut reached = seeds;
    loop {
        let more: Vec<String> = edges
            .iter()
            .filter(|(name, _)| !reached.contains(*name))
            .filter(|(_, dependencies)| dependencies.iter().any(|dep| reached.contains(dep)))
            .map(|(name, _)| (*name).clone())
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

    #[test]
    fn follows_dependents_transitively_and_leaves_the_rest() {
        let locked = [("a", ""), ("b", "a"), ("c", "b"), ("d", "")];
        let traced = TracedWorkspace {
            locked: locked
                .map(|(name, dependency)| (name.to_owned(), vec![dependency.to_owned()]))
                .into(),
            ..TracedWorkspace::default()
        };
        let reached = with_dependents(BTreeSet::from(["b".to_owned()]), &traced);
        assert_eq!(reached, BTreeSet::from(["b".to_owned(), "c".to_owned()]));
    }
}
