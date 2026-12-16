use std::fs;
use std::path::Path;

use super::{Disposition, PlannedFile, plan_asset, repository_root};

const TARGET: &str = ".github/workflows/baseline.yml";
const WORKFLOW: &str = include_str!("../../../assets/baseline-ci.yml");
const RUNNER: &str = "    runs-on: ubuntu-latest\n";
const CACHE: &str = "uses: Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0 # v2.9.3\n";

/// The CI job, at the repository root, where GitHub reads workflows. A
/// project below the root gets a working directory. Nothing is planned over
/// a workflow that already runs the check.
pub fn plan_workflow(project: &Path) -> anyhow::Result<PlannedFile> {
    let project = project.canonicalize()?;
    let repository = repository_root(&project);
    let nested = project.strip_prefix(&repository)?;
    let up = "../".repeat(nested.components().count());

    let running = fs::read_dir(repository.join(".github/workflows"))
        .into_iter()
        .flatten()
        .flatten()
        .find(|entry| {
            fs::read_to_string(entry.path()).is_ok_and(|text| text.contains("cargo baseline check"))
        });
    if let Some(entry) = running {
        return Ok(PlannedFile {
            path: format!(
                "{up}.github/workflows/{}",
                entry.file_name().to_string_lossy()
            ),
            disposition: Disposition::Unchanged,
            detail: "already runs cargo baseline check".to_owned(),
            content: None,
        });
    }

    let mut content = WORKFLOW.replace("{version}", env!("CARGO_PKG_VERSION"));
    if !up.is_empty() {
        let directory = nested.to_string_lossy().replace('\\', "/");
        content = content
            .replace(
                RUNNER,
                &format!(
                    "{RUNNER}    defaults:\n      run:\n        working-directory: {directory}\n"
                ),
            )
            .replace(
                CACHE,
                &format!("{CACHE}        with:\n          workspaces: {directory}\n"),
            )
            .replace(
                "manifest-path: ./Cargo.toml",
                &format!("manifest-path: {directory}/Cargo.toml"),
            );
    }
    Ok(plan_asset(&project, &format!("{up}{TARGET}"), &content))
}
