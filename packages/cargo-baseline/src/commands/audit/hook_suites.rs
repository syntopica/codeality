use super::hook_suite_observation::hook_suite_observation;
use super::lefthook_suites::lefthook_suites;
use super::pre_commit_suites::pre_commit_suites;
use super::script_runs_suite::script_runs_suite;
use crate::engine::diagnostic::Diagnostic;
use serde_json::Value;
use std::path::Path;

pub fn hook_suites(root: &Path, default_is_whole: bool) -> anyhow::Result<Vec<Diagnostic>> {
    let mut found = Vec::new();
    for file in [
        "lefthook.yml",
        "lefthook.yaml",
        ".lefthook.yml",
        ".lefthook.yaml",
        ".pre-commit-config.yaml",
    ] {
        let path = root.join(file);
        if !path.is_file() {
            continue;
        }
        let config: Value = match serde_yaml_ng::from_str(&std::fs::read_to_string(&path)?) {
            Ok(config) => config,
            Err(error) => {
                eprintln!("audit: could not read {}: {error}", path.display());
                continue;
            }
        };
        let hooks = if file == ".pre-commit-config.yaml" {
            pre_commit_suites(&config, default_is_whole)
        } else {
            ["pre-commit", "pre-push"]
                .into_iter()
                .filter(|name| lefthook_suites(&config[*name], default_is_whole))
                .map(str::to_owned)
                .collect()
        };
        found.extend(hooks.iter().map(|name| hook_suite_observation(&path, name)));
    }
    for name in ["pre-commit", "pre-push"] {
        let path = root.join(".husky").join(name);
        if path.is_file() && script_runs_suite(&std::fs::read_to_string(&path)?, default_is_whole) {
            found.push(hook_suite_observation(&path, name));
        }
    }
    Ok(found)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_lefthook_husky_and_pre_commit_commands_only() -> anyhow::Result<()> {
        let root = tempfile::tempdir()?;
        let path = root.path();
        std::fs::create_dir(path.join(".husky"))?;
        std::fs::write(path.join(".husky/pre-commit"), "cargo baseline affected")?;
        std::fs::write(
            path.join(".husky/pre-push"),
            "cargo fmt && cargo test --workspace",
        )?;
        std::fs::write(
            path.join("lefthook.yml"),
            "pre-commit:\n  jobs:\n    - group:\n        jobs:\n          - run: cargo nextest run --workspace\npre-push:\n  commands:\n    smoke:\n      run: cargo test --workspace -- smoke\n",
        )?;
        std::fs::write(
            path.join(".pre-commit-config.yaml"),
            "repos:\n  - repo: local\n    hooks:\n      - id: full\n        entry: cargo test\n        args: [--workspace]\n        pass_filenames: false\n      - id: narrow\n        entry: cargo test -p one\n        pass_filenames: false\n",
        )?;
        let found = hook_suites(path, false)?;
        assert_eq!(found.len(), 3);
        assert!(found.iter().all(|d| d.rule == "hook-runs-suite"));
        Ok(())
    }
}
