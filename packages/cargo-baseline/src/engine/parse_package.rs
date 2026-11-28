use std::path::PathBuf;

use serde_json::Value;

use super::parse_target::parse_target;
use super::workspace_package::WorkspacePackage;

/// One entry of `packages` in `cargo metadata` output. A dependency counts
/// only when it has a `path`, which is what a workspace member has.
pub fn parse_package(package: &Value) -> Option<WorkspacePackage> {
    let manifest = PathBuf::from(package.get("manifest_path")?.as_str()?);
    let dependencies = package
        .get("dependencies")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter(|dep| dep.get("path").is_some_and(|path| !path.is_null()))
        .filter_map(|dep| dep.get("name")?.as_str().map(str::to_owned))
        .collect();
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
        targets,
    })
}
