use std::path::Path;

use super::source_files::source_files;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::package_target::PackageTarget;
use crate::engine::severity::Severity;

/// Parses every file of the crate that `source_files` lists.
pub(super) fn parse_source_files(
    root: &Path,
    targets: &[PackageTarget],
    diagnostics: &mut Vec<Diagnostic>,
) -> Vec<FileContext> {
    let mut files = Vec::new();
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
