use serde::Serialize;

use super::Disposition;

/// A path init would create, merge into, or leave alone. `path` is relative
/// to the project; `content` is the whole file after the change, when there
/// is one.
#[derive(Debug, Serialize)]
pub struct PlannedFile {
    pub path: String,
    pub disposition: Disposition,
    pub detail: String,
    pub content: Option<String>,
}
