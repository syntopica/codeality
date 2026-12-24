use serde_yaml_ng::Value;

use super::check_directories::check_directories;

/// The directories the workflow `text` runs `cargo baseline check` on, see
/// `script_check_directories`. A file that is not YAML runs nothing.
pub fn workflow_checks(text: &str) -> Vec<Option<String>> {
    let workflow: Value = serde_yaml_ng::from_str(text).unwrap_or(Value::Null);
    check_directories(&workflow, Some(""))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_nearest_working_directory_applies() {
        let text = "defaults:\n  run:\n    working-directory: apps/one\njobs:\n  a:\n    steps:\n      \
             - run: cargo baseline check\n  b:\n    defaults:\n      run:\n        \
             working-directory: apps/two\n    steps:\n      - run: cargo baseline check\n      \
             - run: cargo baseline check\n        working-directory: ./apps/three\n";
        let checks: Vec<String> = workflow_checks(text).into_iter().flatten().collect();
        assert_eq!(checks, ["apps/one", "apps/two", "apps/three"]);
    }

    #[test]
    fn a_matrix_may_be_any_directory() {
        let directory = "jobs:\n  a:\n    steps:\n      - run: cargo baseline check\n        \
             working-directory: ${{ matrix.crate }}\n";
        assert_eq!(workflow_checks(directory), [None]);
        let command = "jobs:\n  a:\n    strategy:\n      matrix:\n        \
             run: [cargo fmt, cargo baseline check]\n    steps:\n      - run: ${{ matrix.run }}\n";
        assert_eq!(workflow_checks(command), [None]);
    }

    #[test]
    fn a_comment_or_a_name_runs_nothing() {
        for text in [
            "# TODO: add cargo baseline check\njobs: {}\n",
            "jobs:\n  a:\n    name: cargo baseline check\n    steps: []\n",
            "jobs:\n  a:\n    steps:\n      - run: |\n          # cargo baseline check\n          ls\n",
            "jobs: [\n  cargo baseline check",
        ] {
            assert!(workflow_checks(text).is_empty(), "{text}");
        }
    }
}
