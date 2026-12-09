/// Recognize direct full-workspace Cargo test invocations. Unknown arguments
/// may select a package, target or test, so require known whole-suite flags.
pub fn runs_workspace_tests(argv: &[&str], default_is_whole: bool) -> bool {
    let argv = argv.strip_prefix(&["exec"]).unwrap_or(argv);
    let Some(flags) = argv
        .strip_prefix(&["cargo", "test"])
        .or_else(|| argv.strip_prefix(&["cargo", "nextest", "run"]))
    else {
        return false;
    };
    let mut workspace = default_is_whole;
    let mut harness = false;
    for arg in flags {
        if harness {
            if !matches!(*arg, "--nocapture" | "--no-capture" | "--show-output") {
                return false;
            }
            continue;
        }
        match *arg {
            "--" => harness = true,
            "--workspace" | "--all" => workspace = true,
            "--all-features"
            | "--no-default-features"
            | "--release"
            | "--locked"
            | "--frozen"
            | "--offline"
            | "-q"
            | "--quiet"
            | "-v"
            | "--verbose"
            | "--no-fail-fast"
            | "--all-targets"
            | "--nocapture"
            | "--no-capture" => {}
            _ => return false,
        }
    }
    workspace
}
