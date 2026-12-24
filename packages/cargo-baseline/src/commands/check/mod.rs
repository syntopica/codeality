mod check_crate;
mod configuration_dir;
mod file_rules;
mod lints_scope;
mod parse_source_files;
mod partition_by_severity;
mod print_diagnostics;
mod run;
mod run_rules;
mod run_tips;
mod select_crate_roots;
mod tip_findings;
mod warn_unread_configurations;

pub use run::run;
