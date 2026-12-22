mod baseline_command;
mod changes;
mod cli;
mod commands;
mod config;
mod engine;
mod rules;
mod tips;

use clap::Parser;

fn main() -> anyhow::Result<()> {
    let cli::Cli::Baseline(cmd) = cli::Cli::parse();
    match cmd {
        cli::BaselineCommand::Check { path } => commands::check::run(&path),
        cli::BaselineCommand::Affected {
            path,
            base,
            plan,
            extra,
        } => commands::affected::run(&path, &base, plan, &extra),
        cli::BaselineCommand::Test { path, jobs, extra } => {
            commands::test::run(&path, jobs, &extra)
        }
        cli::BaselineCommand::RecordTestBinary { argv } => commands::test::record_binary(argv),
        cli::BaselineCommand::Audit { path } => commands::audit::run(&path),
        cli::BaselineCommand::Measure { path } => commands::measure::run(&path),
        cli::BaselineCommand::Init {
            path,
            ci,
            check,
            json,
        } => commands::init::run(&path, ci, check, json),
    }
}
