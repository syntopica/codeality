use crate::engine::rule::Rule;
use crate::rules::barrel_only_mod::BarrelOnlyMod;
use crate::rules::file_matches_item::FileMatchesItem;
use crate::rules::max_file_lines::MaxFileLines;
use crate::rules::max_trait_methods::MaxTraitMethods;
use crate::rules::no_inline_sql::NoInlineSql;
use crate::rules::one_primary_unit::OnePrimaryUnit;
use crate::rules::sync_tauri_command::SyncTauriCommand;
use crate::rules::tauri_command_placement::TauriCommandPlacement;

/// The rules that read one source file at a time.
pub(super) fn file_rules() -> Vec<Box<dyn Rule>> {
    vec![
        Box::new(MaxFileLines),
        Box::new(OnePrimaryUnit),
        Box::new(NoInlineSql),
        Box::new(MaxTraitMethods),
        Box::new(BarrelOnlyMod),
        Box::new(TauriCommandPlacement),
        Box::new(SyncTauriCommand),
        Box::new(FileMatchesItem),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::RULE_NAMES;

    #[test]
    fn the_configuration_knows_the_rules_that_run() {
        // `run` applies `lints-inheritance` itself.
        let rules = file_rules();
        let names = rules.iter().map(|rule| rule.name());
        let names: Vec<_> = names.chain(["lints-inheritance"]).collect();
        assert_eq!(names, RULE_NAMES);
    }
}
