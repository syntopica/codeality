use std::path::PathBuf;

/// A `mod name;` that loads another file.
pub struct ModuleDeclaration {
    /// The files it can load. Which one exists is not decided here.
    pub candidates: Vec<PathBuf>,
    /// Whether it is compiled only under test, by its own attributes or by
    /// those of an inline module around it.
    pub cfg_test: bool,
    /// Whether a `#[path]` names the file.
    pub explicit_path: bool,
}
