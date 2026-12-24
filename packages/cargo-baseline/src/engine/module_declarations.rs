use std::path::Path;

use super::collect_module_declarations::collect_module_declarations;
use super::file_context::FileContext;
use super::is_binary_root::is_binary_root;
use super::module_declaration::ModuleDeclaration;
use super::module_directory::module_directory;

/// Every `mod name;` of a file, those inside inline modules included.
/// `by_path` says the file itself was loaded through `#[path]`, which changes
/// where its modules live.
///
/// A `#[path]` is relative to the directory of the file, and inside an inline
/// module to the directory that module stands for.
pub fn module_declarations(ctx: &FileContext, by_path: bool) -> Vec<ModuleDeclaration> {
    let own = ctx.path.parent().unwrap_or(Path::new(""));
    let mut found = Vec::new();
    let children = module_directory(&ctx.path, by_path || is_binary_root(&ctx.path, &ctx.ast));
    collect_module_declarations(&ctx.ast.items, own, &children, false, &mut found);
    found
}
