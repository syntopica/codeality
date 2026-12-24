use std::path::Path;

use super::owning_package::owning_package;
use super::traced_workspace::TracedWorkspace;

/// The names of the packages a changed path belongs to: the one that owns it,
/// and those below it. Git reports a submodule as the one path of its
/// directory, which can hold several.
pub fn packages_at(path: &Path, traced: &TracedWorkspace) -> Vec<String> {
    let packages = || traced.members.iter().chain(&traced.outside);
    let below = packages().filter(|package| package.dir.starts_with(path));
    owning_package(path, packages())
        .into_iter()
        .chain(below)
        .map(|package| package.name.clone())
        .collect()
}
