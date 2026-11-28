use anyhow::Context;
use serde_json::Value;

use super::parse_package::parse_package;
use super::workspace_package::WorkspacePackage;

/// The workspace members in `cargo metadata --no-deps` output.
pub fn parse_metadata(json: &str) -> anyhow::Result<Vec<WorkspacePackage>> {
    let value: Value = serde_json::from_str(json).context("parsing cargo metadata output")?;
    let packages = value
        .get("packages")
        .and_then(Value::as_array)
        .context("cargo metadata output has no `packages`")?;
    Ok(packages.iter().filter_map(parse_package).collect())
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::path::PathBuf;

    use super::*;

    const METADATA: &str = r#"{"packages":[
      {"name":"a","manifest_path":"/w/a/Cargo.toml","dependencies":[
        {"name":"serde","path":null},{"name":"b","path":"/w/b","kind":"dev"}],
       "targets":[{"name":"a","kind":["lib"],"src_path":"/w/a/src/lib.rs","doctest":true},
                  {"name":"t","kind":["test"],"src_path":"/w/a/tests/t.rs","doctest":false}]},
      {"name":"b","manifest_path":"/w/b/Cargo.toml","dependencies":[],"targets":[]}]}"#;

    #[test]
    fn reads_members_path_dependencies_and_targets() {
        let packages = parse_metadata(METADATA).unwrap();
        assert_eq!(packages.len(), 2);
        assert_eq!(packages[0].name, "a");
        assert_eq!(packages[0].dir, PathBuf::from("/w/a"));
        assert_eq!(packages[0].dependencies, vec!["b"]);
        assert_eq!(packages[0].targets.len(), 2);
        assert!(packages[0].targets[0].doctest);
        assert_eq!(packages[0].targets[1].kinds, vec!["test"]);
    }

    #[test]
    fn rejects_output_without_packages() {
        assert!(parse_metadata("{}").is_err());
    }
}
