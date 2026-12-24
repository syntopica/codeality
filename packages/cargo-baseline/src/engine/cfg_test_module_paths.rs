use std::collections::{HashMap, HashSet};
use std::path::PathBuf;

use crate::engine::crate_module_declarations::crate_module_declarations;
use crate::engine::file_context::FileContext;
use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::engine::is_test_scope_file::is_test_scope_file;

/// The files a crate reaches only through `#[cfg(test)] mod name;`.
///
/// A file declared that way is compiled only under test, but nothing inside it
/// says so: read on its own it is ordinary code, and every structural rule
/// charged it as production, its test `unwrap()` calls included. The adopter
/// could add `#![cfg(test)]` at the top of each such file, but that is a tax
/// for a limitation of ours, when the declaring `mod` is already in the ASTs
/// we parsed.
///
/// `module_declarations` says which files a declaration can name. A path that
/// no file has simply never matches.
///
/// Test scope is inherited: a plain `mod deeper;` inside a file already
/// reached under `cfg(test)` is test scope too, so the walk repeats until it
/// stops finding new files. A file that production code declares as well is
/// not test scope. Integration tests under `tests/` have no say: one that
/// loads a source file through `#[path]` does not make it a test.
pub fn cfg_test_module_paths(files: &[FileContext]) -> HashSet<PathBuf> {
    let mut declared: HashMap<PathBuf, Vec<(&FileContext, bool)>> = HashMap::new();
    for (ctx, declaration) in crate_module_declarations(files) {
        for path in declaration.candidates {
            let by = declared.entry(path).or_default();
            by.push((ctx, declaration.cfg_test));
        }
    }
    let mut found: HashSet<PathBuf> = HashSet::new();
    loop {
        let before = found.len();
        for (path, declarations) in &declared {
            let mut counted = declarations
                .iter()
                .filter_map(|(ctx, cfg_test)| {
                    let inherited = is_cfg_test_item(&ctx.ast.attrs) || found.contains(&ctx.path);
                    let integration = is_test_scope_file(ctx, &HashSet::new());
                    (inherited || !integration).then_some(inherited || *cfg_test)
                })
                .peekable();
            if counted.peek().is_some() && counted.all(|test| test) {
                found.insert(path.clone());
            }
        }
        if found.len() == before {
            return found;
        }
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use std::path::Path;

    fn ctx(path: &str, src: &str) -> FileContext {
        FileContext::parse(Path::new(path), src.into()).unwrap()
    }

    #[test]
    fn resolves_a_sibling_module_declared_under_cfg_test() {
        let files = vec![ctx(
            "src/ops/mod.rs",
            "#[cfg(test)]\nmod hash_cache_tests;\n",
        )];
        let found = cfg_test_module_paths(&files);
        assert!(found.contains(Path::new("src/ops/hash_cache_tests.rs")));
        assert!(found.contains(Path::new("src/ops/hash_cache_tests/mod.rs")));
    }

    #[test]
    fn resolves_against_the_declaring_files_own_directory() {
        // 2018 edition: `src/ops.rs` owns `src/ops/`.
        let files = vec![ctx("src/ops.rs", "#[cfg(test)]\nmod helpers;\n")];
        let found = cfg_test_module_paths(&files);
        assert!(found.contains(Path::new("src/ops/helpers.rs")));
    }

    #[test]
    fn ignores_a_plain_module_declaration() {
        let files = vec![ctx("src/lib.rs", "mod ops;\n")];
        assert!(cfg_test_module_paths(&files).is_empty());
    }

    #[test]
    fn ignores_an_inline_module() {
        let files = vec![ctx("src/lib.rs", "#[cfg(test)]\nmod tests { }\n")];
        assert!(cfg_test_module_paths(&files).is_empty());
    }

    #[test]
    fn inherits_test_scope_through_a_plain_child() {
        let files = vec![
            ctx("src/lib.rs", "#[cfg(test)]\nmod suite;\n"),
            ctx("src/suite.rs", "mod deeper;\n"),
        ];
        let found = cfg_test_module_paths(&files);
        assert!(found.contains(Path::new("src/suite.rs")));
        assert!(found.contains(Path::new("src/suite/deeper.rs")));
    }

    /// The files of `sources` that are test scope.
    fn found_in(sources: &[(&str, &str)]) -> Vec<String> {
        let files: Vec<_> = sources.iter().map(|(path, src)| ctx(path, src)).collect();
        let found = cfg_test_module_paths(&files);
        sources
            .iter()
            .filter(|(path, _)| found.contains(Path::new(path)))
            .map(|(path, _)| (*path).to_owned())
            .collect()
    }

    #[test]
    fn a_path_attribute_resolves_against_the_directory_of_the_file() {
        let found = found_in(&[
            (
                "./src/store.rs",
                "#[cfg(test)]\n#[path = \"store_tests.rs\"]\nmod tests;\n\
                 #[path = \"../shared/./fake.rs\"]\n#[cfg(test)]\nmod fake;\n\
                 #[path = \"store_impl.rs\"]\nmod inner;\n",
            ),
            ("./src/store_tests.rs", "mod cases;\n"),
            // A file loaded through `#[path]` keeps its modules beside it.
            ("./src/cases.rs", ""),
            ("./shared/fake.rs", ""),
            ("./src/store_impl.rs", "#[cfg(test)]\nmod impl_tests;\n"),
            ("./src/impl_tests.rs", ""),
            ("./src/store/tests.rs", ""),
        ]);
        assert_eq!(
            found,
            [
                "./src/store_tests.rs",
                "./src/cases.rs",
                "./shared/fake.rs",
                "./src/impl_tests.rs"
            ]
        );
    }

    #[test]
    fn a_raw_identifier_names_the_file_without_its_prefix() {
        let found = found_in(&[
            ("src/lib.rs", "#[cfg(test)]\nmod r#type;\n"),
            ("src/type.rs", "mod r#match;\n"),
            ("src/type/match.rs", ""),
        ]);
        assert_eq!(found, ["src/type.rs", "src/type/match.rs"]);
    }

    #[test]
    fn the_root_of_a_binary_keeps_its_modules_beside_it() {
        let tests = "#[cfg(test)]\nmod cases;\n";
        let found = found_in(&[
            ("src/bin/migrate.rs", &format!("fn main() {{}}\n{tests}")),
            ("src/bin/cases.rs", ""),
            ("src/bin/migrate/cases.rs", ""),
            // Without a `main` this is a module like any other.
            ("src/server.rs", tests),
            ("src/server/cases.rs", ""),
            ("src/cases.rs", ""),
        ]);
        assert_eq!(found, ["src/bin/cases.rs", "src/server/cases.rs"]);
    }

    #[test]
    fn modules_inside_an_inline_test_module_are_test_scope() {
        let found = found_in(&[
            (
                "src/store.rs",
                "#[cfg(test)]\nmod checks {\n  mod plain;\n  \
                 #[path = \"named.rs\"]\n  mod other;\n}\n",
            ),
            ("src/store/checks/plain.rs", ""),
            ("src/store/checks/named.rs", ""),
            ("src/named.rs", ""),
        ]);
        assert_eq!(
            found,
            ["src/store/checks/plain.rs", "src/store/checks/named.rs"]
        );
    }

    #[test]
    fn a_file_production_declares_too_is_not_test_scope() {
        let found = found_in(&[
            (
                "src/lib.rs",
                "mod store;\n#[cfg(test)]\n#[path = \"store.rs\"]\nmod again;\n",
            ),
            ("src/store.rs", "mod part;\n"),
            ("src/store/part.rs", ""),
            ("src/part.rs", ""),
        ]);
        assert!(found.is_empty(), "{found:?}");
    }

    #[test]
    fn an_integration_test_does_not_make_a_source_file_a_test() {
        let load = "#[cfg(test)]\n#[path = \"../src/main.rs\"]\nmod app;\n";
        let found = found_in(&[("tests/app.rs", load), ("src/main.rs", "")]);
        assert!(found.is_empty(), "{found:?}");
        let found = found_in(&[
            ("tests/app.rs", "#[path = \"../src/fake.rs\"]\nmod fake;\n"),
            ("src/lib.rs", "#[cfg(test)]\nmod fake;\n"),
            ("src/fake.rs", ""),
        ]);
        assert_eq!(found, ["src/fake.rs"]);
    }
}
