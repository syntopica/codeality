mod check_crate;
mod file_rules;
mod parse_source_files;
mod partition_by_severity;
mod print_diagnostics;
mod run;
mod run_rules;
mod run_tips;
mod select_crate_roots;
mod tip_findings;

pub use run::run;
