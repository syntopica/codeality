use std::path::Path;

use crate::engine::crate_info::CrateInfo;

/// What `lints-inheritance` reads. The lint table is in the root manifest, so
/// a member that follows the configuration of its workspace is judged as a
/// check at the root judges it. One with a `baseline.toml` of its own stands
/// alone.
pub(super) fn lints_scope(info: CrateInfo, configured_in: &Path) -> anyhow::Result<CrateInfo> {
    if info.root == configured_in {
        return Ok(info);
    }
    let mut workspace = CrateInfo::load(configured_in)?;
    workspace.member_roots = vec![info.root];
    Ok(workspace)
}
