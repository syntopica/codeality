use anyhow::Context;
use serde_json::Value;

use super::parse_package::parse_package;
use super::workspace::Workspace;

/// The workspace root and members in `cargo metadata --no-deps` output.
pub fn parse_metadata(json: &str) -> anyhow::Result<Workspace> {
    let value: Value = serde_json::from_str(json).context("parsing cargo metadata output")?;
    let packages = value
        .get("packages")
        .and_then(Value::as_array)
        .context("cargo metadata output has no `packages`")?;
    let root = value
        .get("workspace_root")
        .and_then(Value::as_str)
        .context("cargo metadata output has no `workspace_root`")?;
    Ok(Workspace {
        root: root.into(),
        packages: packages.iter().filter_map(parse_package).collect(),
    })
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::path::PathBuf;

    use super::*;

    const METADATA: &str = r#"{"workspace_root":"/w","packages":[
      {"name":"a","manifest_path":"/w/a/Cargo.toml","dependencies":[
        {"name":"serde","path":null},{"name":"b","path":"/w/b","kind":"dev"}],
       "targets":[{"name":"a","kind":["lib"],"src_path":"/w/a/src/lib.rs","doctest":true},
                  {"name":"t","kind":["test"],"src_path":"/w/a/tests/t.rs","doctest":false}]},
      {"name":"b","manifest_path":"/w/b/Cargo.toml","dependencies":[],"targets":[]}]}"#;

    #[test]
    fn reads_members_dependencies_and_targets() {
        let workspace = parse_metadata(METADATA).unwrap();
        assert_eq!(workspace.root, PathBuf::from("/w"));
        let packages = workspace.packages;
        assert_eq!(packages.len(), 2);
        assert_eq!(packages[0].name, "a");
        assert_eq!(packages[0].dir, PathBuf::from("/w/a"));
        assert_eq!(packages[0].dependencies, vec!["serde", "b"]);
        assert_eq!(packages[0].path_dependencies, [PathBuf::from("/w/b")]);
        assert_eq!(packages[0].targets.len(), 2);
        assert!(packages[0].targets[0].doctest);
        assert_eq!(packages[0].targets[1].kinds, vec!["test"]);
    }

    #[test]
    fn rejects_output_without_packages_or_root() {
        assert!(parse_metadata(r#"{"workspace_root":"/w"}"#).is_err());
        assert!(parse_metadata(r#"{"packages":[]}"#).is_err());
    }
}
