use super::workspace_package::WorkspacePackage;

/// Cargo rejects --doc for binary-only selections. Select the intersection
/// with targets that have doctests enabled in the workspace metadata.
pub fn doctest_args(packages: &[WorkspacePackage], selected: Option<&[String]>) -> Vec<String> {
    let mut args = Vec::new();
    for package in packages.iter().filter(|package| {
        selected.is_none_or(|names| names.contains(&package.name))
            && package.targets.iter().any(|target| target.doctest)
    }) {
        if args.is_empty() {
            args.extend(["test".to_owned(), "--doc".to_owned()]);
        }
        args.extend(["-p".to_owned(), package.name.clone()]);
    }
    args
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::package_target::PackageTarget;

    #[test]
    fn only_enabled_doctests_in_selected_packages_are_scheduled() {
        let packages: Vec<_> = [("a", true), ("b", false), ("c", true)]
            .into_iter()
            .map(|(name, doctest)| WorkspacePackage {
                name: name.into(),
                dir: name.into(),
                dependencies: vec![],
                path_dependencies: Vec::new(),
                targets: vec![PackageTarget {
                    name: name.into(),
                    kinds: vec!["lib".into()],
                    src_path: "src/lib.rs".into(),
                    doctest,
                }],
            })
            .collect();
        assert_eq!(
            doctest_args(&packages, None),
            ["test", "--doc", "-p", "a", "-p", "c"]
        );
        assert_eq!(
            doctest_args(&packages, Some(&["b".into(), "c".into()])),
            ["test", "--doc", "-p", "c"]
        );
        assert!(doctest_args(&packages, Some(&["b".into()])).is_empty());
    }
}
