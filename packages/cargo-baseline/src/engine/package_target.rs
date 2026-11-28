use std::path::PathBuf;

/// One target of a workspace package, as `cargo metadata` lists it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PackageTarget {
    pub name: String,
    pub kinds: Vec<String>,
    pub src_path: PathBuf,
    pub doctest: bool,
}
