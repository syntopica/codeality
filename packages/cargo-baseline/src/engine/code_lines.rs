use std::collections::BTreeSet;

use proc_macro2::{Delimiter, Span, TokenStream, TokenTree};

/// The lines of `tokens` that hold code. A comment has no token, except a doc
/// comment, whose tokens carry the span of the comment and are left out by it.
///
/// Read off the tokens because the text alone cannot tell a comment from a
/// string that contains `/*`.
pub fn code_lines(tokens: TokenStream) -> BTreeSet<usize> {
    // Only `#`, `!` and `[..]` can stand for a doc comment, and reading the
    // source back is the slow part of this.
    let is_comment = |span: Span| span.source_text().is_some_and(|text| text.starts_with('/'));
    let mut lines = BTreeSet::new();
    for token in tokens {
        match token {
            TokenTree::Group(group) => {
                if group.delimiter() == Delimiter::Bracket && is_comment(group.span_open()) {
                    continue;
                }
                lines.insert(group.span_open().start().line);
                lines.insert(group.span_close().end().line);
                lines.extend(code_lines(group.stream()));
            }
            TokenTree::Punct(mark)
                if matches!(mark.as_char(), '#' | '!') && is_comment(mark.span()) => {}
            other => {
                let span = other.span();
                lines.extend(span.start().line..=span.end().line);
            }
        }
    }
    lines
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn lines(src: &str) -> Vec<usize> {
        code_lines(src.parse().unwrap()).into_iter().collect()
    }

    #[test]
    fn leaves_out_comments_and_keeps_divisions() {
        assert_eq!(lines("// a\n/// b\nfn c() {\n/* d */\ne / f\n}"), [3, 5, 6]);
    }

    #[test]
    fn covers_every_line_of_a_string() {
        assert_eq!(lines("a(\n\"/*\n\n//\")"), [1, 2, 3, 4]);
    }
}
