use std::path::Path;

use walkdir::{DirEntry, WalkDir};

use super::is_build_output::is_build_output;

/// Every entry under `dir`, skipping build output and any nested crate. A
/// linked directory is an entry and is not entered.
///
/// A directory with its own `Cargo.toml` belongs to a different crate and is
/// not this one's source: `<crate>/tests` is walked as a root, and this
/// crate's own deliberately-broken fixtures live at
/// `tests/fixtures/<crate>/src`, where every rule they exist to trigger would
/// otherwise be reported against the crate under test.
pub fn walk_sources(dir: &Path) -> impl Iterator<Item = DirEntry> {
    WalkDir::new(dir)
        .into_iter()
        .filter_entry(|e| {
            e.depth() == 0 || !(is_build_output(e.path()) || e.path().join("Cargo.toml").is_file())
        })
        .filter_map(Result::ok)
}
