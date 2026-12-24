use std::path::Path;

use syn::ext::IdentExt;

use super::is_cfg_test_item::is_cfg_test_item;
use super::join_module_path::join_module_path;
use super::module_declaration::ModuleDeclaration;
use super::path_attribute::path_attribute;

/// Adds the `mod name;` declarations among `items` to `found`, going into
/// inline modules. A `#[path]` resolves against `path_base` and a plain name
/// against `directory`; inside an inline module both are its own directory.
pub fn collect_module_declarations(
    items: &[syn::Item],
    path_base: &Path,
    directory: &Path,
    in_cfg_test: bool,
    found: &mut Vec<ModuleDeclaration>,
) {
    for item in items {
        let syn::Item::Mod(module) = item else {
            continue;
        };
        let cfg_test = in_cfg_test || is_cfg_test_item(&module.attrs);
        let explicit = path_attribute(&module.attrs);
        // `mod r#type;` lives in `type.rs`.
        let name = &module.ident.unraw().to_string();
        if let Some((_, items)) = &module.content {
            let inner = explicit.map_or_else(
                || directory.join(name),
                |value| join_module_path(path_base, &value),
            );
            collect_module_declarations(items, &inner, &inner, cfg_test, found);
            continue;
        }
        found.push(ModuleDeclaration {
            explicit_path: explicit.is_some(),
            candidates: explicit.map_or_else(
                || {
                    vec![
                        directory.join(format!("{name}.rs")),
                        directory.join(name).join("mod.rs"),
                    ]
                },
                |value| vec![join_module_path(path_base, &value)],
            ),
            cfg_test,
        });
    }
}
