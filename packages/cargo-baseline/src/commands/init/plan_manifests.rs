use std::path::Path;

use anyhow::Context;

use super::kept_manifest::kept_manifest;
use super::lint_table::lint_table;
use super::merge_lints::merge_lints;
use super::plan_crate_manifest::plan_crate_manifest;
use super::read_manifest::read_manifest;
use super::{PlannedFile, is_workspace, workspace_members};

const INHERIT: &str = "\n[lints]\nworkspace = true\n";

/// The lint table, appended to a Cargo.toml that has none: to the workspace
/// root, with every member inheriting it, or to a single crate, which may be a
/// member of `workspace`. A manifest with a lint table of its own is left
/// alone. A project without a Cargo.toml plans nothing here.
pub fn plan_manifests(
    project: &Path,
    workspace: Option<&Path>,
) -> anyhow::Result<Vec<PlannedFile>> {
    let Some((text, manifest)) = read_manifest(project)? else {
        return Ok(Vec::new());
    };
    if !is_workspace(&manifest) {
        let planned = plan_crate_manifest(project, workspace, &text, &manifest)?;
        return Ok(vec![planned]);
    }

    let shared = manifest
        .get("workspace")
        .and_then(|workspace| workspace.get("lints"))
        .is_some();
    let inherits = manifest.contains_key("package") && !manifest.contains_key("lints");
    let addition = [
        if shared { "" } else { lint_table() },
        if inherits { INHERIT } else { "" },
    ]
    .concat();
    let root = "Cargo.toml".to_owned();
    let mut planned = vec![if addition.is_empty() {
        kept_manifest(root)
    } else {
        merge_lints(root, &text, &addition)
    }];
    // Cargo refuses a member that inherits a table the root does not have.
    let refused = planned.iter().all(|file| file.content.is_none()) && !shared;
    if refused {
        return Ok(planned);
    }
    let members = match workspace_members(project) {
        // A member already inherits the table the root lacks, and Cargo reads
        // no member until it is back.
        Err(error) if !shared && format!("{error:#}").contains("`workspace.lints`") => {
            if let Some(root) = planned.first_mut() {
                root.detail = "adds the lint table a member already inherits; \
                               run init again for the other members"
                    .to_owned();
            }
            Vec::new()
        }
        members => members?,
    };
    for member in members {
        let path = format!("{member}/Cargo.toml");
        let (text, parsed) = read_manifest(&project.join(&member))?
            .with_context(|| format!("{path} is not there any more"))?;
        planned.push(if parsed.contains_key("lints") {
            kept_manifest(path)
        } else {
            merge_lints(path, &text, INHERIT)
        });
    }
    Ok(planned)
}
