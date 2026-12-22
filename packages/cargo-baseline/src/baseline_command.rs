use std::path::PathBuf;

use clap::Subcommand;

#[derive(Subcommand)]
pub enum BaselineCommand {
    /// Run structural rules and tips over a crate or workspace
    Check {
        #[arg(default_value = ".")]
        path: PathBuf,
    },
    /// Run only the tests the changed files reach (committed, staged, unstaged, untracked)
    Affected {
        #[arg(default_value = ".")]
        path: PathBuf,
        /// Ref the committed changes are measured from
        #[arg(long, default_value = "HEAD")]
        base: String,
        /// Print the plan and run nothing
        #[arg(long)]
        plan: bool,
        /// Extra arguments for `cargo test`, after `--`
        #[arg(last = true)]
        extra: Vec<String>,
    },
    /// Run every workspace test like `cargo test --workspace`, several test binaries at once
    Test {
        #[arg(default_value = ".")]
        path: PathBuf,
        /// Test binaries running at once (default: half the cores)
        #[arg(long)]
        jobs: Option<usize>,
        /// Build flags for `cargo test`, after `--`
        #[arg(last = true)]
        extra: Vec<String>,
    },
    /// The runner `test` gives Cargo; it writes the call down and runs nothing
    #[command(hide = true)]
    RecordTestBinary {
        #[arg(last = true)]
        argv: Vec<String>,
    },
    /// Print test-cost observations (advice only, never fails)
    Audit {
        #[arg(default_value = ".")]
        path: PathBuf,
    },
    /// Time the workspace tests with nextest and measure the separate doctest run
    Measure {
        #[arg(default_value = ".")]
        path: PathBuf,
    },
    /// Scaffold baseline.toml, clippy.toml, rustfmt.toml, deny.toml, toolchain and lints
    Init {
        #[arg(default_value = ".")]
        path: PathBuf,
        /// Also write a GitHub Actions workflow
        #[arg(long)]
        ci: bool,
        /// Print the plan and write nothing
        #[arg(long)]
        check: bool,
        /// Print one JSON object per planned file
        #[arg(long)]
        json: bool,
    },
}
