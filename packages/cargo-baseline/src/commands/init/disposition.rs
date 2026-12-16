use serde::Serialize;

/// What init would do to one path. The words are those of every
/// codeality init; `conflict` is not among them because init never replaces a
/// file that exists.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Disposition {
    Create,
    Merge,
    Unchanged,
}
