use std::collections::HashSet;
use std::path::PathBuf;

use super::file_context::FileContext;
use super::module_declaration::ModuleDeclaration;
use super::module_declarations::module_declarations;

/// The module declarations of every file, each with the file it is in. Where
/// the modules of a file live depends on whether another one loads it through
/// `#[path]`, so this repeats until no new file is loaded that way. The root of
/// a target keeps its modules in the same place as such a file.
pub fn crate_module_declarations(files: &[FileContext]) -> Vec<(&FileContext, ModuleDeclaration)> {
    let roots = files.iter().filter(|ctx| ctx.is_crate_root);
    let mut by_path: HashSet<PathBuf> = roots.map(|ctx| ctx.path.clone()).collect();
    loop {
        let before = by_path.len();
        let all: Vec<_> = files
            .iter()
            .flat_map(|ctx| {
                let own = module_declarations(ctx, by_path.contains(&ctx.path));
                own.into_iter().map(move |declaration| (ctx, declaration))
            })
            .collect();
        by_path.extend(
            all.iter()
                .filter(|(_, declaration)| declaration.explicit_path)
                .flat_map(|(_, declaration)| declaration.candidates.clone()),
        );
        if by_path.len() == before {
            return all;
        }
    }
}
