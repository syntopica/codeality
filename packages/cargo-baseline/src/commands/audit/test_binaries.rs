use crate::engine::diagnostic::Diagnostic;
use crate::engine::severity::Severity;
use crate::engine::workspace_package::WorkspacePackage;

/// One observation per package with more than `max` integration-test files.
/// Cargo builds and links each `tests/*.rs` as its own binary, so many small
/// files cost link time; the Cargo book suggests one `tests/<name>/main.rs`.
pub fn test_binaries(packages: &[WorkspacePackage], max: usize) -> Vec<Diagnostic> {
    packages
        .iter()
        .filter_map(|package| {
            let count = package
                .targets
                .iter()
                .filter(|target| target.kinds.iter().any(|kind| kind == "test"))
                .count();
            (count > max).then(|| Diagnostic {
                path: package.dir.join("Cargo.toml"),
                line: 1,
                rule: "test-binaries",
                severity: Severity::Observation,
                message: format!(
                    "{} has {count} integration-test binaries (observe above {max}); each tests/*.rs is built and linked separately, group them under one tests/<name>/main.rs",
                    package.name
                ),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::package_target::PackageTarget;

    fn package_with_tests(count: usize) -> WorkspacePackage {
        let targets = (0..count)
            .map(|i| PackageTarget {
                name: format!("t{i}"),
                kinds: vec!["test".into()],
                src_path: format!("/w/tests/t{i}.rs").into(),
                doctest: false,
            })
            .collect();
        WorkspacePackage {
            name: "a".into(),
            dir: "/w".into(),
            dependencies: Vec::new(),
            path_dependencies: Vec::new(),
            targets,
        }
    }

    #[test]
    fn reports_only_above_the_limit() {
        assert!(test_binaries(&[package_with_tests(5)], 5).is_empty());
        let found = test_binaries(&[package_with_tests(6)], 5);
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].severity, Severity::Observation);
    }
}
