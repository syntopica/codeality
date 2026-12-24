use std::path::Path;

use crate::engine::join_module_path::join_module_path;
use crate::engine::package_target::PackageTarget;
use crate::engine::workspace::Workspace;

/// The targets of the crate in `root`, their files spelled from `root` as the
/// walk of its directories spells them.
pub(super) fn crate_targets(root: &Path, workspace: &Workspace) -> Vec<PackageTarget> {
    let canonical = root.canonicalize().ok();
    let package = workspace
        .packages
        .iter()
        .find(|package| Some(&package.dir) == canonical.as_ref());
    let targets = package.into_iter().flat_map(|package| {
        package.targets.iter().cloned().map(|mut target| {
            if let Ok(local) = target.src_path.strip_prefix(&package.dir) {
                target.src_path = join_module_path(root, &local.to_string_lossy());
            }
            target
        })
    });
    targets.collect()
}
