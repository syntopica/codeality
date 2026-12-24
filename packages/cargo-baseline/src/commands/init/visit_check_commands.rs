use tree_sitter::Node;

use super::join_directory::join_directory;

/// Collects, for every `cargo baseline check` below `node`, the directory it
/// checks: `directory` after each `cd` before it, joined with its argument. A
/// `cd` in a subshell ends with the subshell.
pub fn visit_check_commands(
    node: Node<'_>,
    source: &str,
    directory: &mut Option<String>,
    found: &mut Vec<Option<String>>,
) {
    if node.kind() == "command" {
        let mut cursor = node.walk();
        let argv: Vec<&str> = node
            .child_by_field_name("name")
            .into_iter()
            .chain(node.children_by_field_name("argument", &mut cursor))
            .filter_map(|field| source.get(field.byte_range()))
            .map(|word| word.trim_matches(['\'', '"']))
            .collect();
        if let ["cd", target @ ..] = argv.as_slice() {
            let target = target.first().copied().unwrap_or("~");
            *directory = join_directory(directory.as_deref(), target);
        }
        // Cargo may follow a wrapper such as `time`, or a `+toolchain`.
        let check = argv
            .windows(2)
            .position(|pair| pair == ["baseline", "check"]);
        let call = check
            .and_then(|at| argv.split_at_checked(at))
            .filter(|(cargo, _)| cargo.iter().any(|word| word.starts_with("cargo")));
        if let Some((_, rest)) = call {
            let path = rest.iter().skip(2).find(|word| !word.starts_with('-'));
            found.push(join_directory(directory.as_deref(), path.unwrap_or(&".")));
        }
    }
    let mut inner = directory.clone();
    let scope = if node.kind() == "subshell" {
        &mut inner
    } else {
        directory
    };
    for child in node.named_children(&mut node.walk()) {
        visit_check_commands(child, source, scope, found);
    }
}
