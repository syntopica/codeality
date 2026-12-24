use std::sync::LazyLock;

use regex::Regex;
use tree_sitter::Parser;

use super::visit_check_commands::visit_check_commands;

#[allow(clippy::unwrap_used)] // the pattern is a compile-time constant
static EXPRESSION: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\$\{\{.*?\}\}").unwrap());

/// The directories a workflow's `run` script, started in `directory`, runs
/// `cargo baseline check` on, relative to the repository root. `None` stands
/// for one that only the run itself knows. A comment runs nothing.
pub fn script_check_directories(script: &str, directory: Option<String>) -> Vec<Option<String>> {
    // `${{ .. }}` is not shell and would end the parse of its command.
    let source = EXPRESSION.replace_all(script, "$$EXPRESSION");
    let mut parser = Parser::new();
    let mut found = Vec::new();
    let tree = parser
        .set_language(&tree_sitter_bash::LANGUAGE.into())
        .ok()
        .and_then(|()| parser.parse(source.as_ref(), None));
    if let Some(tree) = tree {
        let mut directory = directory;
        visit_check_commands(tree.root_node(), &source, &mut directory, &mut found);
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    fn checked(script: &str) -> Vec<Option<String>> {
        script_check_directories(script, Some(String::new()))
    }

    fn known(directories: &[&str]) -> Vec<Option<String>> {
        directories.iter().map(|dir| Some((*dir).into())).collect()
    }

    #[test]
    fn follows_the_shell_to_the_directory() {
        for (script, expected) in [
            ("cargo baseline check", vec![""]),
            ("cargo +stable baseline check ./apps/one/", vec!["apps/one"]),
            ("cd apps/one && cargo baseline check", vec!["apps/one"]),
            (
                "(cd a && cargo baseline check)\n(cd 'b c' && time cargo baseline check)",
                vec!["a", "b c"],
            ),
            ("cd a\ncargo baseline check > out.txt", vec!["a"]),
            ("cargo baseline check \\\n  apps/two", vec!["apps/two"]),
            ("# TODO: add cargo baseline check", vec![]),
            ("cargo fmt # then cargo baseline check", vec![]),
            ("echo 'cargo baseline check'", vec![]),
            ("cargo baseline audit && cargo check", vec![]),
        ] {
            assert_eq!(checked(script), known(&expected), "{script}");
        }
    }

    #[test]
    fn cannot_tell_a_directory_that_is_computed() {
        for script in [
            "cargo baseline check ${{ matrix.crate }}",
            "cd ${{ matrix.crate }} && cargo baseline check",
            "for d in a b; do (cd $d && cargo baseline check); done",
        ] {
            assert_eq!(checked(script), [None], "{script}");
        }
    }
}
