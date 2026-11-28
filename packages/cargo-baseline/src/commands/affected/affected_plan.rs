use std::path::PathBuf;

/// What `affected` runs: the whole workspace, the tests of some packages, or
/// nothing because no package is reached. `ignored` lists changed files that
/// belong to no package.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AffectedPlan {
    Full {
        reason: String,
    },
    Packages {
        names: Vec<String>,
        ignored: Vec<PathBuf>,
    },
    None {
        ignored: Vec<PathBuf>,
    },
}
