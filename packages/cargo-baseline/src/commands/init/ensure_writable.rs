use std::path::Path;

use anyhow::ensure;

use super::is_inside;

/// Fails when init could not write the file `path` of `project`: it resolves
/// outside `repository`, something on the way to it is not a directory, or it
/// is read-only. Asked for every file before the first one is written.
pub fn ensure_writable(repository: &Path, project: &Path, path: &str) -> anyhow::Result<()> {
    let target = project.join(path);
    ensure!(
        is_inside(repository, &target),
        "{path} resolves outside the repository"
    );
    let parent = target
        .ancestors()
        .skip(1)
        .find(|dir| dir.symlink_metadata().is_ok());
    ensure!(
        parent.is_none_or(Path::is_dir),
        "{path} cannot be written: a file is in the place of its directory"
    );
    let read_only = target
        .metadata()
        .is_ok_and(|found| found.permissions().readonly());
    ensure!(!read_only, "{path} is read-only");
    Ok(())
}
