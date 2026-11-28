use std::path::PathBuf;

/// A file that differs from the base ref; `path` is absolute.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChangedFile {
    pub path: PathBuf,
    pub deleted: bool,
}
