use std::path::{Path, PathBuf};

/// Names on stderr the `baseline.toml` of each member that a run at the
/// workspace root does not read, so its limits do not vanish unnoticed.
pub(super) fn warn_unread_configurations(root: &Path, crates: &[PathBuf]) {
    let configurations = crates
        .iter()
        .filter(|member| member.as_path() != root)
        .map(|member| member.join("baseline.toml"));
    for path in configurations.filter(|path| path.is_file()) {
        eprintln!(
            "baseline: {} is not read here, the one of the workspace root applies; it is read by \
             a check started in its directory",
            path.display()
        );
    }
}
