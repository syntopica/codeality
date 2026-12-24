use std::path::{Path, PathBuf};

/// The directory the `mod name;` declarations of `file` resolve against, under
/// the 2018 edition: its own for `lib.rs`, `main.rs`, `mod.rs` and any
/// file that `owns_directory` (a crate root under another name, or one loaded
/// through `#[path]`), and `foo/` for any other `foo.rs`.
pub fn module_directory(file: &Path, owns_directory: bool) -> PathBuf {
    let parent = file.parent().unwrap_or(Path::new("")).to_path_buf();
    match file.file_stem().and_then(|stem| stem.to_str()) {
        Some("mod" | "lib" | "main") | None => parent,
        Some(_) if owns_directory => parent,
        Some(stem) => parent.join(stem),
    }
}
