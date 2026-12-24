use proc_macro2::{Delimiter, TokenStream, TokenTree};

/// The line of every `.unwrap()` and `.expect(..)` call in `tokens`, one entry
/// per call, macro arguments included.
///
/// Read off the tokens rather than the text, so a comment, a doc example or a
/// string that names the call is not one.
pub fn unwrap_call_lines(tokens: TokenStream) -> Vec<usize> {
    let tokens: Vec<TokenTree> = tokens.into_iter().collect();
    let mut lines = Vec::new();
    for (index, token) in tokens.iter().enumerate() {
        match token {
            TokenTree::Group(group) => lines.extend(unwrap_call_lines(group.stream())),
            TokenTree::Punct(dot) if dot.as_char() == '.' => {
                if let (Some(TokenTree::Ident(method)), Some(TokenTree::Group(args))) =
                    (tokens.get(index + 1), tokens.get(index + 2))
                {
                    let called = args.delimiter() == Delimiter::Parenthesis
                        && (method == "expect" || (method == "unwrap" && args.stream().is_empty()));
                    if called {
                        lines.push(method.span().start().line);
                    }
                }
            }
            _ => {}
        }
    }
    lines
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn lines(src: &str) -> Vec<usize> {
        unwrap_call_lines(src.parse().unwrap())
    }

    #[test]
    fn finds_nested_and_chained_calls() {
        assert_eq!(
            lines("a.unwrap()\n.b(c.expect(\"c\"))\n.unwrap()"),
            [1, 2, 3]
        );
    }

    #[test]
    fn ignores_other_methods_and_fields() {
        assert!(lines("a.unwrap_or(1); a.unwrap; unwrap(); a.unwrap(1)").is_empty());
    }
}
