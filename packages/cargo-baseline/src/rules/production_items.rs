use crate::engine::is_cfg_test_item::is_cfg_test_item;

/// The items of a file and of the inline modules in it, in the order they are
/// written. A `#[cfg(test)] mod { .. }` is left out with all it holds; the
/// attributes of any other item are for the rule to read.
pub fn production_items(items: &[syn::Item]) -> Vec<&syn::Item> {
    let mut found = Vec::new();
    for item in items {
        let module = match item {
            syn::Item::Mod(module) => Some(module),
            _ => None,
        };
        if module.is_some_and(|module| is_cfg_test_item(&module.attrs)) {
            continue;
        }
        found.push(item);
        if let Some((_, inner)) = module.and_then(|module| module.content.as_ref()) {
            found.extend(production_items(inner));
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goes_into_modules_that_are_not_tests() {
        let file: syn::File = syn::parse_quote! {
            fn a() {}
            mod one { fn b() {} mod two { fn c() {} #[cfg(test)] mod tests { fn no() {} } } }
            mod elsewhere;
            #[cfg(test)]
            mod tests { fn no() {} mod inner { fn no() {} } }
            fn d() {}
        };
        let names: Vec<String> = production_items(&file.items)
            .into_iter()
            .filter_map(|item| match item {
                syn::Item::Fn(f) => Some(f.sig.ident.to_string()),
                _ => None,
            })
            .collect();
        assert_eq!(names, ["a", "b", "c", "d"]);
    }
}
