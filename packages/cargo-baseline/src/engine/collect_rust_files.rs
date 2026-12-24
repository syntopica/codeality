use std::path::{Path, PathBuf};

use super::walk_sources::walk_sources;

/// Every `.rs` file `walk_sources` finds under `dir`, sorted.
pub fn collect_rust_files(dir: &Path) -> Vec<PathBuf> {
    let mut files: Vec<PathBuf> = walk_sources(dir)
        .filter(|e| e.path().extension().is_some_and(|x| x == "rs"))
        .map(|e| e.into_path())
        .collect();
    files.sort();
    files
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_module_named_target_and_skips_the_build_output() {
        let dir = tempfile::tempdir().unwrap();
        for path in [
            "Cargo.toml",
            "target/debug/build/out.rs",
            "src/lib.rs",
            "src/target/thing.rs",
            "src/target.rs",
            "src/nested/target/CACHEDIR.TAG",
            "src/nested/target/debug/out.rs",
            "src/other/Cargo.toml",
            "src/other/src/lib.rs",
        ] {
            let path = dir.path().join(path);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, "").unwrap();
        }
        let sources = ["src/lib.rs", "src/target.rs", "src/target/thing.rs"];
        let mut expected = sources.map(|path| dir.path().join(path));
        expected.sort();
        assert_eq!(collect_rust_files(&dir.path().join("src")), expected);
        assert_eq!(collect_rust_files(dir.path()), expected);
    }
}
