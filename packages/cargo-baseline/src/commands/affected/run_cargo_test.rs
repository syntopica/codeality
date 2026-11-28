use std::path::Path;

/// Runs `cargo <args>` in `root` with inherited output; true when it passed.
pub fn run_cargo_test(root: &Path, args: &[String]) -> anyhow::Result<bool> {
    let status = std::process::Command::new("cargo")
        .args(args)
        .current_dir(root)
        .status()?;
    Ok(status.success())
}
