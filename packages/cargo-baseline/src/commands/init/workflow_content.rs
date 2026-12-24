const WORKFLOW: &str = include_str!("../../../assets/baseline-ci.yml");
const RUNNER: &str = "    runs-on: ubuntu-latest\n";
const CACHE: &str = "uses: Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0 # v2.9.3\n";

/// The workflow for the project in `directory`, relative to the repository
/// root and empty for the root itself. The directory is written as a JSON
/// string, which YAML reads whatever the name holds (`@app`, `app: #1`).
pub fn workflow_content(directory: &str) -> anyhow::Result<String> {
    let content = WORKFLOW.replace("{version}", env!("CARGO_PKG_VERSION"));
    if directory.is_empty() {
        return Ok(content);
    }
    let name = serde_json::to_string(&format!("baseline {directory}"))?;
    let manifest = serde_json::to_string(&format!("{directory}/Cargo.toml"))?;
    let directory = serde_json::to_string(directory)?;
    Ok(content
        .replace("name: baseline\n", &format!("name: {name}\n"))
        .replace(
            RUNNER,
            &format!("{RUNNER}    defaults:\n      run:\n        working-directory: {directory}\n"),
        )
        .replace(
            CACHE,
            &format!("{CACHE}        with:\n          workspaces: {directory}\n"),
        )
        .replace(
            "manifest-path: ./Cargo.toml",
            &format!("manifest-path: {manifest}"),
        ))
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn the_directory_survives_yaml() {
        for directory in ["src-tauri", "@app", "app: #1", "it's \"new\""] {
            let text = workflow_content(directory).unwrap();
            let workflow: serde_yaml_ng::Value = serde_yaml_ng::from_str(&text).unwrap();
            let job = &workflow["jobs"]["check"];
            assert_eq!(job["defaults"]["run"]["working-directory"], directory);
            let inputs: Vec<_> = job["steps"].as_sequence().unwrap().iter().collect();
            let input = |name: &str| inputs.iter().find_map(|step| step["with"].get(name));
            assert_eq!(input("workspaces").unwrap(), directory);
            let manifest = format!("{directory}/Cargo.toml");
            assert_eq!(input("manifest-path").unwrap(), manifest.as_str());
        }
    }
}
