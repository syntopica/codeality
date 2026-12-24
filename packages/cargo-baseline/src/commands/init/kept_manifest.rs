use super::{Disposition, PlannedFile};

/// A manifest init leaves alone, because the project chose its lints.
pub fn kept_manifest(path: String) -> PlannedFile {
    PlannedFile {
        path,
        disposition: Disposition::Unchanged,
        detail: "has a lint table of its own".to_owned(),
        content: None,
    }
}
