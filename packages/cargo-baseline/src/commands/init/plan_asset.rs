use std::path::Path;

use super::{Disposition, PlannedFile};

/// A file init writes whole when it is absent. One that exists is the
/// project's own, whatever it says.
pub fn plan_asset(project: &Path, path: &str, content: &str) -> PlannedFile {
    let exists = project.join(path).symlink_metadata().is_ok();
    PlannedFile {
        path: path.to_owned(),
        disposition: if exists {
            Disposition::Unchanged
        } else {
            Disposition::Create
        },
        detail: if exists { "exists" } else { "not present" }.to_owned(),
        content: (!exists).then(|| content.to_owned()),
    }
}
