use std::path::Path;

use super::config_asset::ConfigAsset;
use super::plan_config::plan_config;
use super::{Disposition, PlannedFile, plan_asset, plan_manifests, plan_workflow};

const CONFIGS: &[ConfigAsset] = &[
    ConfigAsset {
        names: &["baseline.toml"],
        searches_parents: false,
        content: include_str!("../../../assets/baseline.toml"),
    },
    ConfigAsset {
        names: &["clippy.toml", ".clippy.toml"],
        searches_parents: true,
        content: include_str!("../../../assets/clippy.toml"),
    },
    ConfigAsset {
        names: &["rustfmt.toml", ".rustfmt.toml"],
        searches_parents: true,
        content: include_str!("../../../assets/rustfmt.toml"),
    },
    ConfigAsset {
        names: &[
            "deny.toml",
            ".deny.toml",
            ".cargo/deny.toml",
            ".config/deny.toml",
        ],
        searches_parents: true,
        content: include_str!("../../../assets/deny.toml"),
    },
    ConfigAsset {
        names: &["rust-toolchain.toml", "rust-toolchain"],
        searches_parents: true,
        content: include_str!("../../../assets/rust-toolchain.toml"),
    },
];

/// Everything init would do. It reads; it never writes.
pub fn plan_init(project: &Path, ci: bool) -> anyhow::Result<Vec<PlannedFile>> {
    let mut planned = CONFIGS
        .iter()
        .map(|asset| plan_config(project, asset))
        .collect::<anyhow::Result<Vec<PlannedFile>>>()?;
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
