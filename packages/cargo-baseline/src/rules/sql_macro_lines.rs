use proc_macro2::{TokenStream, TokenTree};

use crate::engine::is_doc_attribute::is_doc_attribute;
use crate::rules::concat_text::concat_text;
use crate::rules::looks_like_sql::looks_like_sql;
use crate::rules::macro_call::macro_call;

/// The lines of the SQL literals among the `arguments` of the macro `name`,
/// calls of other macros in them included. The argument of `include_str!` and
/// its like is a path or a name, and `concat!` is judged as the one string it
/// makes, so a statement cut in two is found, and found once.
pub(crate) fn sql_macro_lines(name: &str, arguments: TokenStream) -> Vec<usize> {
    match name {
        "include_str" | "include_bytes" | "env" | "option_env" => return Vec::new(),
        "concat" => {
            let (text, line) = concat_text(arguments);
            return line.filter(|_| looks_like_sql(&text)).into_iter().collect();
        }
        _ => {}
    }
    let tokens: Vec<TokenTree> = arguments.into_iter().collect();
    let mut rest = tokens.as_slice();
    let mut lines = Vec::new();
    while let Some((token, after)) = rest.split_first() {
        if let Some((name, inner)) = macro_call(rest) {
            lines.extend(sql_macro_lines(&name, inner));
            rest = after.get(2..).unwrap_or_default();
            continue;
        }
        rest = after;
        match token {
            TokenTree::Group(group) if is_doc_attribute(group) => {}
            TokenTree::Group(group) => lines.extend(sql_macro_lines("", group.stream())),
            TokenTree::Literal(literal) => {
                let string = syn::parse2::<syn::LitStr>(TokenTree::from(literal.clone()).into());
                if string.is_ok_and(|string| looks_like_sql(&string.value())) {
                    lines.push(literal.span().start().line);
                }
            }
            _ => {}
        }
    }
    lines
}
