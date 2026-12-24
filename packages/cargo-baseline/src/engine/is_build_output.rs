use std::path::Path;

/// Whether `path` is a `target` directory Cargo writes to, and not a source
/// module of that name: Cargo tags the ones it creates, and an untagged one
/// sits beside a manifest.
pub fn is_build_output(path: &Path) -> bool {
    path.file_name().is_some_and(|name| name == "target")
        && path.is_dir()
        && (path.join("CACHEDIR.TAG").is_file() || path.with_file_name("Cargo.toml").is_file())
}
