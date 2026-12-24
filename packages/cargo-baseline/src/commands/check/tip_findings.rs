use crate::config::BaselineConfig;
use crate::engine::crate_info::CrateInfo;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::tips::anyhow_in_lib_tip::anyhow_in_lib_tip;
use crate::tips::oversized_crate_tip::oversized_crate_tip;
use crate::tips::rusqlite_tip::rusqlite_tip;
use crate::tips::unwrap_density_tip::unwrap_density_tip;

/// What each tip says about one crate, under the name that disables it.
pub(super) fn tip_findings(
    info: &CrateInfo,
    files: &[FileContext],
    cfg: &BaselineConfig,
) -> [(&'static str, Vec<Diagnostic>); 4] {
    [
        ("rusqlite", rusqlite_tip(info, files, cfg)),
        ("anyhow-in-lib", anyhow_in_lib_tip(info, files, cfg)),
        ("unwrap-density", unwrap_density_tip(files, cfg)),
        ("oversized-crate", oversized_crate_tip(info, files, cfg)),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::TIP_NAMES;
    use crate::engine::temp_crate_info::temp_crate_info;

    #[test]
    fn the_configuration_knows_the_tips_that_run() {
        let info = temp_crate_info("bl-tip-findings-names");
        let findings = tip_findings(&info, &[], &BaselineConfig::default());
        assert_eq!(findings.map(|(name, _)| name), TIP_NAMES);
    }
}
