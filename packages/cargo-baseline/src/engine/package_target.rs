use std::path::PathBuf;

/// One target of a workspace package, as `cargo metadata` lists it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PackageTarget {
    pub name: String,
    pub kinds: Vec<String>,
    pub src_path: PathBuf,
    pub doctest: bool,
}

impl PackageTarget {
    /// Whether this is a library, of whatever crate type, or a binary, and not
    /// an example, a test, a bench or the build script.
    pub fn is_product(&self) -> bool {
        let others = ["example", "test", "bench", "custom-build"];
        !self
            .kinds
            .iter()
            .any(|kind| others.contains(&kind.as_str()))
    }
}
