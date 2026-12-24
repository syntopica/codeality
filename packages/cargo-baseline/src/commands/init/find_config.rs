use std::path::Path;

use super::repository_root;

/// The file a tool started in `project` already reads its configuration from,
/// relative to `project`: the first of `names` in the project or, for a tool
/// that searches the parent directories, in the nearest one up to the
/// repository root.
pub fn find_config(
    project: &Path,
    names: &[&str],
    searches_parents: bool,
) -> anyhow::Result<Option<String>> {
    let project = project.canonicalize()?;
    let top = if searches_parents {
        repository_root(&project)
    } else {
        project.clone()
    };
    Ok(project
        .ancestors()
        .take_while(|dir| dir.starts_with(&top))
        .enumerate()
        .flat_map(|(up, dir)| names.iter().map(move |name| (up, dir.join(name), name)))
        .find(|(_, path, _)| path.symlink_metadata().is_ok())
        .map(|(up, _, name)| format!("{}{name}", "../".repeat(up))))
}
