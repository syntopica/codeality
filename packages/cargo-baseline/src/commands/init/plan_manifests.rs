use std::fs;
use std::path::Path;

use anyhow::Context;
use toml::Table;

use super::{Disposition, PlannedFile, is_workspace, workspace_members};

const LINTS: &str = include_str!("../../../assets/workspace-lints.toml");
const INHERIT: &str = "\n[lints]\nworkspace = true\n";

/// The lint table, appended to a Cargo.toml that has none: to the workspace
/// root, with every member inheriting it, or to a single crate. A manifest
/// with a lint table of its own is left alone. A project without a
/// Cargo.toml plans nothing here.
pub fn plan_manifests(project: &Path) -> anyhow::Result<Vec<PlannedFile>> {
    let Ok(text) = fs::read_to_string(project.join("Cargo.toml")) else {
        return Ok(Vec::new());
    };
    let manifest: Table = text.parse().context("Cargo.toml is not valid TOML")?;
    // The asset opens with instructions for pasting it by hand.
    let table = LINTS
        .find("\n[")
        .map_or(LINTS, |start| LINTS.get(start..).unwrap_or(LINTS));

    let merge = |path: String, text: String, addition: &str| PlannedFile {
        path,
        disposition: Disposition::Merge,
        detail: "adds the lint table".to_owned(),
        content: Some(format!("{}\n{addition}", text.trim_end())),
    };
    let untouched = |path: String| PlannedFile {
        path,
        disposition: Disposition::Unchanged,
        detail: "has a lint table of its own".to_owned(),
        content: None,
    };
    let root = "Cargo.toml".to_owned();

    if !is_workspace(&manifest) {
        let own = table.replace("[workspace.lints.", "[lints.");
        return Ok(vec![if manifest.contains_key("lints") {
            untouched(root)
        } else {
            merge(root, text, &own)
        }]);
    }

    let shared = manifest
        .get("workspace")
        .and_then(|workspace| workspace.get("lints"))
        .is_some();
    let inherits = manifest.contains_key("package") && !manifest.contains_key("lints");
    let addition = [
        if shared { "" } else { table },
        if inherits { INHERIT } else { "" },
    ]
    .concat();
    let mut planned = vec![if addition.is_empty() {
        untouched(root)
    } else {
        merge(root, text, &addition)
    }];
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
        let text = fs::read_to_string(project.join(&path))?;
        let parsed: Table = text
            .parse()
            .with_context(|| format!("{path} is not valid TOML"))?;
        planned.push(if parsed.contains_key("lints") {
            untouched(path)
        } else {
            merge(path, text, INHERIT)
        });
    }
    Ok(planned)
}
