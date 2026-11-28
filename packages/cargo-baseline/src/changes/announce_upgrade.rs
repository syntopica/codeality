use std::path::Path;

use super::upgrade_notice::upgrade_notice;

/// Prints the notice for the running version to stderr, if it was just upgraded.
/// Never fails the check: a notice is not a gate.
pub fn announce_upgrade(project_root: &Path) {
    let changelog = include_str!("../../CHANGELOG.md");
    let read_only = std::env::var_os("CI").is_some_and(|value| !value.is_empty());
    match upgrade_notice(
        project_root,
        changelog,
        env!("CARGO_PKG_VERSION"),
        read_only,
    ) {
        Ok(Some(notice)) => eprintln!("{notice}\n"),
        Ok(None) => {}
        Err(error) => eprintln!("baseline-changes: could not record the version: {error}"),
    }
}
