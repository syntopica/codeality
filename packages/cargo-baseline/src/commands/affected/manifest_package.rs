use std::path::Path;

use crate::engine::join_module_path::join_module_path;
use crate::engine::workspace_package::WorkspacePackage;

/// The crate in `dir` as its own `Cargo.toml` describes it, without its
/// targets. None when there is no manifest of a package.
pub fn manifest_package(dir: &Path) -> Option<WorkspacePackage> {
    let text = std::fs::read_to_string(dir.join("Cargo.toml")).ok()?;
    let manifest: toml::Table = toml::from_str(&text).ok()?;
    let mut package = WorkspacePackage {
        name: manifest.get("package")?.get("name")?.as_str()?.to_owned(),
        dir: dir.to_path_buf(),
        dependencies: Vec::new(),
        path_dependencies: Vec::new(),
        targets: Vec::new(),
    };
    let per_target = manifest.get("target").and_then(toml::Value::as_table);
    let per_target = per_target.into_iter().flat_map(toml::Table::values);
    let tables = per_target
        .filter_map(toml::Value::as_table)
        .chain([&manifest]);
    let kinds = ["dependencies", "dev-dependencies", "build-dependencies"];
    for (key, dependency) in tables
        .flat_map(|table| kinds.iter().filter_map(|kind| table.get(*kind)?.as_table()))
        .flatten()
    {
        let text = |name| dependency.get(name).and_then(toml::Value::as_str);
        package
            .dependencies
            .push(text("package").unwrap_or(key).to_owned());
        package
            .path_dependencies
            .extend(text("path").map(|path| join_module_path(dir, path)));
    }
    Some(package)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn reads_every_table_of_dependencies() {
        let dir = tempfile::tempdir().unwrap();
        let manifest = "[package]\nname = \"shared\"\n[dependencies]\nserde = \"1\"\n\
                        short = { path = \"../deep\", package = \"deep\" }\n\
                        [target.'cfg(unix)'.build-dependencies]\ngen = { path = \"gen\" }\n";
        std::fs::write(dir.path().join("Cargo.toml"), manifest).unwrap();
        let mut package = manifest_package(dir.path()).unwrap();
        assert_eq!(package.name, "shared");
        package.dependencies.sort();
        assert_eq!(package.dependencies, ["deep", "gen", "serde"]);
        package.path_dependencies.sort();
        let mut paths = [
            dir.path().parent().unwrap().join("deep"),
            dir.path().join("gen"),
        ];
        paths.sort();
        assert_eq!(package.path_dependencies, paths);
        assert!(manifest_package(&dir.path().join("gone")).is_none());
    }
}
