/// The notes of one release, with its version as a comparable tuple.
pub struct ReleaseSection {
    pub version: (u64, u64, u64),
    pub label: String,
    pub body: String,
}
