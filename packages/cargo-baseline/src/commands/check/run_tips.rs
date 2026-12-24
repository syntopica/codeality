use super::tip_findings::tip_findings;
use crate::config::BaselineConfig;
use crate::engine::crate_info::CrateInfo;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;

pub(super) fn run_tips(
    info: &CrateInfo,
    files: &[FileContext],
    cfg: &BaselineConfig,
    diagnostics: &mut Vec<Diagnostic>,
) {
    for (name, found) in tip_findings(info, files, cfg) {
        if !cfg.disabled_tips.iter().any(|disabled| disabled == name) {
            diagnostics.extend(found);
        }
    }
}
