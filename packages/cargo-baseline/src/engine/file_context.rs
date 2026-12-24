use std::path::{Path, PathBuf};

use anyhow::Context;

pub struct FileContext {
    pub path: PathBuf,
    /// The path inside the crate, for a question the directories above the
    /// crate must not answer. It is `path` until the reader knows the crate.
    pub local: PathBuf,
    /// Whether Cargo builds a target from this file, so its modules lie beside
    /// it whatever its name is.
    pub is_crate_root: bool,
    pub source: String,
    pub ast: syn::File,
}

impl FileContext {
    pub fn parse(path: &Path, source: String) -> anyhow::Result<Self> {
        let ast = syn::parse_file(&source)
            .with_context(|| format!("failed to parse {}", path.display()))?;
        Ok(Self {
            path: path.to_path_buf(),
            local: path.to_path_buf(),
            is_crate_root: false,
            source,
            ast,
        })
    }
}
