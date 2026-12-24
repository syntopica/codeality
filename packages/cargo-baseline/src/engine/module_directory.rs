use std::path::{Path, PathBuf};

/// The directory the `mod name;` declarations of `file` resolve against, under
/// the 2018 edition: its own for `lib.rs`, `main.rs`, `mod.rs` and a file
/// loaded through `#[path]` (`by_path`), and `foo/` for any other `foo.rs`.
pub fn module_directory(file: &Path, by_path: bool) -> PathBuf {
    let parent = file.parent().unwrap_or(Path::new("")).to_path_buf();
    match file.file_stem().and_then(|stem| stem.to_str()) {
        Some("mod" | "lib" | "main") | None => parent,
        Some(_) if by_path => parent,
        Some(stem) => parent.join(stem),
    }
}
