use std::path::Path;

use super::{Disposition, PlannedFile, plan_asset, plan_manifests, plan_workflow};

const ASSETS: &[(&str, &str)] = &[
    (
        "baseline.toml",
        include_str!("../../../assets/baseline.toml"),
    ),
    ("clippy.toml", include_str!("../../../assets/clippy.toml")),
    ("rustfmt.toml", include_str!("../../../assets/rustfmt.toml")),
    ("deny.toml", include_str!("../../../assets/deny.toml")),
    (
        "rust-toolchain.toml",
        include_str!("../../../assets/rust-toolchain.toml"),
    ),
];

/// Everything init would do. It reads; it never writes.
pub fn plan_init(project: &Path, ci: bool) -> anyhow::Result<Vec<PlannedFile>> {
    let mut planned: Vec<PlannedFile> = ASSETS
        .iter()
        .map(|(path, content)| plan_asset(project, path, content))
        .collect();
    let manifests = plan_manifests(project)?;
    // A manifest init does not edit leaves the table to be merged by hand.
    if !manifests
        .iter()
        .any(|file| file.disposition == Disposition::Merge)
    {
        planned.push(plan_asset(
            project,
            "workspace-lints.toml",
            include_str!("../../../assets/workspace-lints.toml"),
        ));
    }
    planned.extend(manifests);
    if ci {
        planned.push(plan_workflow(project)?);
    }
    Ok(planned)
}
