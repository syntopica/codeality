use super::shell_node_runs_suite::shell_node_runs_suite;
use tree_sitter::Parser;

pub fn script_runs_suite(source: &str, default_is_whole: bool) -> bool {
    let mut parser = Parser::new();
    if parser
        .set_language(&tree_sitter_bash::LANGUAGE.into())
        .is_err()
    {
        return false;
    }
    parser
        .parse(source, None)
        .is_some_and(|tree| shell_node_runs_suite(tree.root_node(), source, default_is_whole))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn distinguishes_commands_from_comments_strings_and_filters() {
        assert!(script_runs_suite(
            "cargo fmt && cargo test --workspace --locked",
            false
        ));
        assert!(script_runs_suite(
            "exec cargo nextest run --workspace",
            false
        ));
        assert!(script_runs_suite("cargo test", true));
        assert!(!script_runs_suite("cargo test -p one", true));
        for skip in [
            "cargo test",
            "cargo test -- --workspace",
            "echo 'cargo test --workspace'",
            "# cargo test --workspace",
            "cargo test --workspace -- test_name",
            "cargo test --workspace --exclude x",
            "cargo baseline affected",
            "cargo test --workspace --no-run",
            "cat <<EOF\ncargo test --workspace\nEOF",
        ] {
            assert!(!script_runs_suite(skip, false), "{skip}");
        }
    }
}
