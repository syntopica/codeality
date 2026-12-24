use std::path::Path;

use crate::engine::workspace_package::WorkspacePackage;

/// The package whose directory is the deepest ancestor of `file`.
pub fn owning_package<'a>(
    file: &Path,
    packages: impl IntoIterator<Item = &'a WorkspacePackage>,
) -> Option<&'a WorkspacePackage> {
    packages
        .into_iter()
        .filter(|package| file.starts_with(&package.dir))
        .max_by_key(|package| package.dir.components().count())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn package(name: &str, dir: &str) -> WorkspacePackage {
        WorkspacePackage {
            name: name.into(),
            dir: dir.into(),
            dependencies: Vec::new(),
            path_dependencies: Vec::new(),
            targets: Vec::new(),
        }
    }

    #[test]
    fn nested_member_wins_over_the_root_package() {
        let packages = [package("root", "/w"), package("a", "/w/crates/a")];
        let owner = owning_package(Path::new("/w/crates/a/src/lib.rs"), &packages);
        assert_eq!(owner.map(|p| p.name.as_str()), Some("a"));
        let owner = owning_package(Path::new("/w/src/main.rs"), &packages);
        assert_eq!(owner.map(|p| p.name.as_str()), Some("root"));
    }

    #[test]
    fn file_outside_every_package_has_no_owner() {
        let packages = [package("a", "/w/crates/a")];
        assert!(owning_package(Path::new("/w/docs/x.md"), &packages).is_none());
    }
}
