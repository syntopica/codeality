use super::runs_workspace_tests::runs_workspace_tests;
use tree_sitter::Node;

/// Read the executable and argument fields, so comments, heredocs and
/// strings containing example commands never masquerade as test runs.
pub fn shell_node_runs_suite(node: Node<'_>, source: &str, default_is_whole: bool) -> bool {
    if let Some(name) = node
        .child_by_field_name("name")
        .filter(|_| node.kind() == "command")
    {
        let mut cursor = node.walk();
        let argv = std::iter::once(name)
            .chain(node.children_by_field_name("argument", &mut cursor))
            .map(|field| source[field.byte_range()].trim_matches(['\'', '"']))
            .collect::<Vec<_>>();
        if runs_workspace_tests(&argv, default_is_whole) {
            return true;
        }
    }
    if node.kind() == "function_definition" {
        return false;
    }
    node.named_children(&mut node.walk())
        .any(|child| shell_node_runs_suite(child, source, default_is_whole))
}
