use std::collections::BTreeSet;
use std::path::PathBuf;

use super::file_context::FileContext;
use super::module_declarations::module_declarations;

/// The files rustc reads for the targets whose crate roots are `roots`: each
/// root and the files their `mod name;` lead to. A file that does not parse is
/// listed and leads nowhere. A module declared by a macro is not seen.
pub fn compiled_files(roots: impl IntoIterator<Item = PathBuf>) -> BTreeSet<PathBuf> {
    // The second part says that the modules of the file lie beside it.
    let mut queue: Vec<(PathBuf, bool)> = roots.into_iter().map(|root| (root, true)).collect();
    let mut seen = BTreeSet::new();
    while let Some((path, beside)) = queue.pop() {
        if !path.is_file() || !seen.insert((path.clone(), beside)) {
            continue;
        }
        let parsed = std::fs::read_to_string(&path)
            .map_err(anyhow::Error::from)
            .and_then(|source| FileContext::parse(&path, source));
        for declaration in parsed
            .iter()
            .flat_map(|ctx| module_declarations(ctx, beside))
        {
            let explicit = declaration.explicit_path;
            queue.extend(
                declaration
                    .candidates
                    .into_iter()
                    .map(|file| (file, explicit)),
            );
        }
    }
    seen.into_iter().map(|(path, _)| path).collect()
}
