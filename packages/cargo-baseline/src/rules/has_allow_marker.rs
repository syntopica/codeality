use std::collections::BTreeSet;

use proc_macro2::{TokenStream, TokenTree};
use quote::ToTokens;
use syn::spanned::Spanned;

/// Whether `marker` stands above the function `f` of a file with these
/// `lines`: on the line before its first attribute, or in a `//` comment of
/// its own between that line and the `fn`, such as one below the doc comment.
///
/// A doc comment is text for the reader of the documentation, and a string is
/// data, so neither counts between the attributes.
pub fn has_allow_marker(f: &syn::ItemFn, lines: &[&str], marker: &str) -> bool {
    // The span of an item starts at its first attribute, doc comments included.
    let first = f.span().start().line;
    let above = first.checked_sub(2).and_then(|index| lines.get(index));
    if above.is_some_and(|line| line.contains(marker)) {
        return true;
    }

    // The lines that start inside a literal: a string, or the text of a doc
    // comment, which is a literal with the span of the comment.
    let mut literal_lines = BTreeSet::new();
    let mut streams: Vec<TokenStream> = f.attrs.iter().map(|a| a.to_token_stream()).collect();
    while let Some(stream) = streams.pop() {
        for token in stream {
            match token {
                TokenTree::Group(group) => streams.push(group.stream()),
                TokenTree::Literal(literal) => {
                    let span = literal.span();
                    literal_lines.extend(span.start().line + 1..=span.end().line);
                }
                _ => {}
            }
        }
    }
    (first..f.sig.fn_token.span.start().line)
        .filter(|number| !literal_lines.contains(number))
        .filter_map(|number| lines.get(number - 1))
        .map(|line| line.trim_start())
        // `////` is a plain comment again.
        .filter(|line| line.starts_with("//") && !line.starts_with("//!"))
        .filter(|line| !line.starts_with("///") || line.starts_with("////"))
        .any(|line| line.contains(marker))
}
