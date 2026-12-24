use std::fs;
use std::path::Path;

use super::enclosing_workspace::enclosing_workspace;
use super::workflow_checks::workflow_checks;
use super::workflow_content::workflow_content;
use super::workflow_file_names::workflow_file_names;
use super::{Disposition, PlannedFile, plan_asset, repository_root};
use crate::engine::relative_path::relative_path;

/// The CI job, at the repository root, where GitHub reads workflows. A
/// project below the root gets a working directory. Nothing is planned when a
/// workflow already checks this project or the workspace it is a member of;
/// one that checks another project of the repository leaves this one a file
/// of its own.
pub fn plan_workflow(project: &Path) -> anyhow::Result<PlannedFile> {
    let project = project.canonicalize()?;
    let repository = repository_root(&project);
    let nested = relative_path(&repository, &project);
    let up = "../".repeat(project.strip_prefix(&repository)?.components().count());
    let mut checked = vec![nested.clone()];
    checked.extend(
        enclosing_workspace(&project)
            .filter(|root| root.starts_with(&repository))
            .map(|root| relative_path(&repository, &root)),
    );

    let mut workflows: Vec<(String, Vec<Option<String>>)> =
        fs::read_dir(repository.join(".github/workflows"))
            .into_iter()
            .flatten()
            .flatten()
            .filter_map(|entry| {
                let name = entry.file_name().to_string_lossy().into_owned();
                Some((name, fs::read_to_string(entry.path()).ok()?))
            })
            .filter(|(name, _)| name.ends_with(".yml") || name.ends_with(".yaml"))
            .filter(|(_, text)| text.contains("baseline check"))
            .map(|(name, text)| (name, workflow_checks(&text)))
            .filter(|(_, checks)| !checks.is_empty())
            .collect();
    workflows.sort();
    // A directory only the run knows (`${{ matrix.crate }}`) may be this one.
    let covering = workflows.iter().find(|(_, checks)| {
        let mut checks = checks.iter();
        checks.any(|check| check.as_ref().is_none_or(|check| checked.contains(check)))
    });
    if let Some((name, _)) = covering {
        return Ok(PlannedFile {
            path: format!("{up}.github/workflows/{name}"),
            disposition: Disposition::Unchanged,
            detail: "already runs cargo baseline check".to_owned(),
            content: None,
        });
    }

    let name = workflow_file_names(&nested)
        .find(|name| !workflows.iter().any(|(taken, _)| taken == name))
        .unwrap_or_default();
    let path = format!("{up}.github/workflows/{name}");
    Ok(plan_asset(&project, &path, &workflow_content(&nested)?))
}
