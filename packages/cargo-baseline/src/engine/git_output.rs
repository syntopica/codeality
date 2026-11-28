use std::path::Path;

use anyhow::bail;

use super::git_command::git_command;

/// What `git <args>` prints in `cwd`; fails with git's own message when git does.
pub fn git_output(cwd: &Path, args: &[&str]) -> anyhow::Result<String> {
    let out = git_command(cwd).args(args).output()?;
    if !out.status.success() {
        bail!(
            "git {} failed in {}: {}",
            args.join(" "),
            cwd.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}
