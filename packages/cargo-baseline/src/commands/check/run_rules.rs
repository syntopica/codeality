use super::file_rules::file_rules;
use crate::config::BaselineConfig;
use crate::engine::cfg_test_module_paths::cfg_test_module_paths;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::is_test_scope_file::is_test_scope_file;

pub(super) fn run_rules(
    files: &[FileContext],
    cfg: &BaselineConfig,
    diagnostics: &mut Vec<Diagnostic>,
) {
    // Resolved once for the crate: which file is test scope depends on what
    // some *other* file declares, so it cannot be read per file.
    let declared_test_scope = cfg_test_module_paths(files);

    for rule in file_rules() {
        if cfg.disabled_rules.iter().any(|name| name == rule.name()) {
            continue;
        }
        for ctx in files {
            if !rule.applies_to_test_scope() && is_test_scope_file(ctx, &declared_test_scope) {
                continue;
            }
            diagnostics.extend(rule.check(ctx, cfg));
        }
    }
}
