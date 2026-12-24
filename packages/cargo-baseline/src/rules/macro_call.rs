use proc_macro2::{TokenStream, TokenTree};

/// The name and the arguments of the macro call `tokens` start with, for the
/// inside of another macro, which `syn` leaves unparsed. It is three tokens
/// long: `name`, `!` and the group.
pub(crate) fn macro_call(tokens: &[TokenTree]) -> Option<(String, TokenStream)> {
    match tokens {
        [
            TokenTree::Ident(name),
            TokenTree::Punct(sign),
            TokenTree::Group(arguments),
            ..,
        ] if sign.as_char() == '!' => Some((name.to_string(), arguments.stream())),
        _ => None,
    }
}
