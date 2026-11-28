use std::path::Path;

use super::changed_file::ChangedFile;

/// The files in `diff --name-status --no-renames -z` output: NUL-separated
/// status and path pairs, relative to `top`.
pub fn parse_name_status(top: &Path, output: &str) -> Vec<ChangedFile> {
    let fields: Vec<&str> = output.split('\0').filter(|f| !f.is_empty()).collect();
    fields
        .chunks_exact(2)
        .map(|pair| ChangedFile {
            path: top.join(pair[1]),
            deleted: pair[0] == "D",
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pairs_each_status_with_its_path() {
        let files = parse_name_status(Path::new("/r"), "M\0a/src/lib.rs\0D\0b/x.rs\0");
        assert_eq!(files.len(), 2);
        assert_eq!(files[0].path, Path::new("/r/a/src/lib.rs"));
        assert!(!files[0].deleted);
        assert!(files[1].deleted);
    }
}
