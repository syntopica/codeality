use std::path::Path;

use super::own_source_directory::own_source_directory;
use crate::engine::collect_rust_files::collect_rust_files;
use crate::engine::file_context::FileContext;
use crate::engine::package_target::PackageTarget;
use crate::engine::walk_sources::walk_sources;

/// Names on stderr each linked directory of sources that `check` did not read.
///
/// Links are not followed: one to a directory of the same crate would report
/// every file twice, and one that leaves the repository the code of another
/// project.
pub(super) fn warn_linked_directories(
    root: &Path,
    targets: &[PackageTarget],
    files: &[FileContext],
) {
    let products = targets.iter().filter(|target| target.is_product());
    let mut dirs: Vec<_> = products
        .filter_map(|target| own_source_directory(root, &target.src_path))
        .filter(|dir| !dir.starts_with(root.join("src")) && !dir.starts_with(root.join("tests")))
        .map(Path::to_path_buf)
        .chain([root.join("src"), root.join("tests")])
        .collect();
    dirs.sort();
    dirs.dedup();
    for entry in dirs.iter().flat_map(|dir| walk_sources(dir)) {
        let path = entry.path();
        let skipped = entry.depth() > 0 && entry.path_is_symlink() && path.is_dir();
        // A target inside it can have been read on its own account.
        if skipped
            && !files.iter().any(|ctx| ctx.path.starts_with(path))
            && !collect_rust_files(path).is_empty()
        {
            eprintln!(
                "baseline: {} is a linked directory, its sources were not checked",
                path.display()
            );
        }
    }
}
