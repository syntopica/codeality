#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Severity {
    Error,
    Tip,
    /// A measurement or a reading of the project's config that asks for no change.
    Observation,
}
