use proc_macro2::TokenTree;

use crate::engine::has_tauri_command_attribute::has_tauri_command_attribute;

/// Whether a command is declared as `#[tauri::command(async)]`, alone or
/// beside other arguments. Tauri then runs a plain `fn` on its async runtime
/// instead of the main thread.
///
/// `async` is a keyword, so as a token of its own it can only be the argument.
pub fn has_async_command_argument(attrs: &[syn::Attribute]) -> bool {
    attrs
        .iter()
        .filter(|attr| has_tauri_command_attribute(std::slice::from_ref(attr)))
        .filter_map(|attr| attr.meta.require_list().ok())
        .flat_map(|list| list.tokens.clone())
        .any(|token| matches!(token, TokenTree::Ident(ident) if ident == "async"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_argument_of_the_command_attribute() {
        let f: syn::ItemFn = syn::parse_quote! { #[tauri::command(async)] fn a() {} };
        assert!(has_async_command_argument(&f.attrs));
    }

    #[test]
    fn ignores_the_argument_of_another_attribute() {
        let f: syn::ItemFn = syn::parse_quote! { #[tauri::command] #[other(async)] fn a() {} };
        assert!(!has_async_command_argument(&f.attrs));
    }
}
