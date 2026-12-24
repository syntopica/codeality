/// Whether `group` is the `[doc = "..."]` that a doc comment among the tokens
/// of a macro call turns into. `syn` leaves those tokens unparsed.
pub fn is_doc_attribute(group: &proc_macro2::Group) -> bool {
    let mut tokens = group.stream().into_iter();
    group.delimiter() == proc_macro2::Delimiter::Bracket
        && matches!(tokens.next(), Some(proc_macro2::TokenTree::Ident(name)) if name == "doc")
        && matches!(tokens.next(), Some(proc_macro2::TokenTree::Punct(sign)) if sign.as_char() == '=')
}
