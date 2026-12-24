use proc_macro2::{TokenStream, TokenTree};

use crate::rules::macro_call::macro_call;

/// The text `concat!` makes of its arguments and the line of the first string
/// among them. A part only the compiler knows, such as `env!("NAME")`, reads
/// `{}`, as in a format string.
pub(crate) fn concat_text(arguments: TokenStream) -> (String, Option<usize>) {
    let tokens: Vec<TokenTree> = arguments.into_iter().collect();
    let mut rest = tokens.as_slice();
    let mut text = String::new();
    let mut line = None;
    while let Some((token, after)) = rest.split_first() {
        let call = macro_call(rest);
        rest = after;
        if let Some((name, inner)) = call {
            rest = after.get(2..).unwrap_or_default();
            let (part, start) = if name == "concat" {
                concat_text(inner)
            } else {
                ("{}".to_owned(), None)
            };
            text.push_str(&part);
            line = line.or(start);
            continue;
        }
        match token {
            TokenTree::Literal(literal) => {
                let string = syn::parse2::<syn::LitStr>(TokenTree::from(literal.clone()).into());
                if string.is_ok() {
                    line = line.or(Some(literal.span().start().line));
                }
                text.push_str(
                    &string.map_or_else(|_| literal.to_string(), |string| string.value()),
                );
            }
            TokenTree::Punct(_) => {}
            TokenTree::Ident(_) | TokenTree::Group(_) => text.push_str("{}"),
        }
    }
    (text, line)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_what_it_knows() {
        let arguments = quote::quote! { "a ", concat!("b ", 1), env!("X"), " c", };
        assert_eq!(concat_text(arguments).0, "a b 1{} c");
    }
}
