use std::path::PathBuf;

use serde_json::Value;

use super::parse_target::parse_target;
use super::workspace_package::WorkspacePackage;

/// One entry of `packages` in `cargo metadata` output. A dependency without a
/// `path` counts by its name: a `[patch]` can put a workspace member behind it.
pub fn parse_package(package: &Value) -> Option<WorkspacePackage> {
    let manifest = PathBuf::from(package.get("manifest_path")?.as_str()?);
    let mut dependencies = Vec::new();
    let mut path_dependencies = Vec::new();
    for dependency in package.get("dependencies")?.as_array()? {
        dependencies.push(dependency.get("name")?.as_str()?.to_owned());
        path_dependencies.extend(
            dependency
                .get("path")
                .and_then(Value::as_str)
                .map(PathBuf::from),
        );
    }
    let targets = package
        .get("targets")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(parse_target)
        .collect();
    Some(WorkspacePackage {
        name: package.get("name")?.as_str()?.to_owned(),
        dir: manifest.parent()?.to_path_buf(),
        dependencies,
        path_dependencies,
        targets,
    })
}
