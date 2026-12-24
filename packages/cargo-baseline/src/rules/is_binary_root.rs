use std::path::Path;

use crate::engine::is_cfg_test_item::is_cfg_test_item;

/// Whether the file is the crate root of a binary other than `main.rs`.
///
/// Cargo names the binary after the file (`src/bin/migrate.rs`), or the
/// manifest points at it (`[[bin]] path = "src/server.rs"`), so the name is
/// not free to follow the item inside. The private `fn main` is what tells a
/// root from a module: in a module nothing could call it. A `pub fn main` is
/// callable, so it only counts directly under `src/bin`, where Cargo builds
/// every file as a binary.
pub fn is_binary_root(path: &Path, ast: &syn::File) -> bool {
    let in_src_bin = path.parent().is_some_and(|dir| dir.ends_with("src/bin"));
    ast.items.iter().any(|item| {
        matches!(
            item,
            syn::Item::Fn(f) if f.sig.ident == "main"
                && !is_cfg_test_item(&f.attrs)
                && (in_src_bin || matches!(f.vis, syn::Visibility::Inherited))
        )
    })
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn is_root(path: &str, src: &str) -> bool {
        is_binary_root(Path::new(path), &syn::parse_file(src).unwrap())
    }

    #[test]
    fn a_file_with_a_private_main_is_a_root() {
        assert!(is_root("src/bin/migrate.rs", "fn main() {}"));
        assert!(is_root("src/server.rs", "struct Args; fn main() {}"));
    }

    #[test]
    fn a_public_main_is_a_root_only_under_src_bin() {
        assert!(is_root("src/bin/migrate.rs", "pub fn main() {}"));
        assert!(!is_root("src/cli.rs", "pub fn main() {}"));
        assert!(!is_root("src/bin/migrate/step.rs", "pub fn main() {}"));
    }

    #[test]
    fn a_file_without_a_production_main_is_not_a_root() {
        assert!(!is_root("src/bin/migrate.rs", "pub struct Store;"));
        assert!(!is_root("src/store.rs", "#[cfg(test)] fn main() {}"));
    }
}
