use std::path::Path;

/// Whether `target` resolves to a place under `root`, symbolic links
/// followed. A target that does not exist yet is judged by its nearest
/// existing directory, and a dangling link is never inside.
pub fn is_inside(root: &Path, target: &Path) -> bool {
    let existing = target
        .ancestors()
        .find(|path| path.symlink_metadata().is_ok());
    match (
        root.canonicalize(),
        existing.and_then(|path| path.canonicalize().ok()),
    ) {
        (Ok(root), Some(found)) => found.starts_with(root),
        _ => false,
    }
}
