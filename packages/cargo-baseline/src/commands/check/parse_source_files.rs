use std::cell::LazyCell;
use std::path::Path;

use super::source_files::source_files;
use crate::engine::compiled_files::compiled_files;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::package_target::PackageTarget;
use crate::engine::severity::Severity;

/// Parses every file of the crate that `source_files` lists.
///
/// A file below `tests` that no target leads to is data of a test, such as a
/// compile-fail case, and may hold what rustc rejects on purpose: one that does
/// not parse is left out instead of reported.
pub(super) fn parse_source_files(
    root: &Path,
    targets: &[PackageTarget],
    diagnostics: &mut Vec<Diagnostic>,
) -> Vec<FileContext> {
    let mut files = Vec::new();
    let compiled = LazyCell::new(|| compiled_files(targets.iter().map(|t| t.src_path.clone())));
    for path in source_files(root, targets) {
        let parsed = std::fs::read_to_string(&path)
            .map_err(anyhow::Error::from)
            .and_then(|source| FileContext::parse(&path, source));
        match parsed {
            Ok(mut ctx) => {
                ctx.is_crate_root = targets.iter().any(|target| target.src_path == path);
                if let Ok(local) = path.strip_prefix(root) {
                    ctx.local = local.to_path_buf();
                }
                files.push(ctx);
            }
            Err(_) if path.starts_with(root.join("tests")) && !compiled.contains(&path) => {}
            Err(err) => diagnostics.push(Diagnostic {
                path,
                line: 1,
                rule: "parse-error",
                severity: Severity::Error,
                message: err.to_string(),
            }),
        }
    }
    files
}
