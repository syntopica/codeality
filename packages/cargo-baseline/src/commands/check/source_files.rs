use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use crate::engine::collect_rust_files::collect_rust_files;
use crate::engine::compiled_files::compiled_files;
use crate::engine::is_build_output::is_build_output;
use crate::engine::package_target::PackageTarget;

/// The files of a crate that `check` reads: everything under `src` and
/// `tests`, and the sources of a library or binary the manifest puts elsewhere.
///
/// Such a target brings its whole directory, as `src` does. In the directory
/// of the crate itself, in that of the examples or benches, in another crate or
/// outside this one, the directory holds more than the target: there only the
/// files its modules lead to count. Code generated into the build output is
/// nobody's to fix and stays out.
///
/// `tests` is walked because cargo integration tests are code the crate ships
/// and maintains, and leaving them unread put them outside every rule rather
/// than deliberately exempting them. Which rules actually speak there is
/// decided per rule, by `Rule::applies_to_test_scope`.
pub(super) fn source_files(root: &Path, targets: &[PackageTarget]) -> BTreeSet<PathBuf> {
    let mut files: BTreeSet<PathBuf> = ["src", "tests"]
        .iter()
        .flat_map(|dir| collect_rust_files(&root.join(dir)))
        .collect();
    let shared = [root.join("examples"), root.join("benches")];
    for target in targets.iter().filter(|target| target.is_product()) {
        let file = &target.src_path;
        let inside = file
            .strip_prefix(root)
            .is_ok_and(|local| !local.starts_with(".."));
        let generated = file
            .ancestors()
            .take_while(|dir| *dir != root)
            .any(is_build_output);
        if files.contains(file) || (inside && generated) {
            continue;
        }
        // Listed even when it is not there, so that reading it fails.
        files.insert(file.clone());
        let own = file.parent().filter(|dir| {
            inside
                && *dir != root
                && !shared.iter().any(|other| dir.starts_with(other))
                && !dir.join("Cargo.toml").is_file()
        });
        match own {
            Some(dir) => files.extend(collect_rust_files(dir)),
            None => files.extend(compiled_files([file.clone()])),
        }
    }
    files
}
