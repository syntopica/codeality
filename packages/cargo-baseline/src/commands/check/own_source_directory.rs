use std::path::Path;

/// The directory a library or binary outside `src` has for itself, or None
/// when it holds more than that target: the directory of the crate, of its
/// examples or benches, of another crate, or one outside `root`.
pub(super) fn own_source_directory<'a>(root: &Path, target: &'a Path) -> Option<&'a Path> {
    let dir = target.parent()?;
    let local = dir.strip_prefix(root).ok()?;
    let shared = ["..", "examples", "benches"];
    let own = local != Path::new("")
        && !shared.iter().any(|other| local.starts_with(other))
        && !dir.join("Cargo.toml").is_file();
    own.then_some(dir)
}
