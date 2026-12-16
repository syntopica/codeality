use std::fs;
use std::path::Path;

use super::{is_inside, plan_init, repository_root};

/// `cargo baseline init`: prints the plan, one JSON object per line under
/// `json`, and writes it unless `check`. A plan that cannot be made (an
/// unreadable Cargo.toml) is an error before anything is written.
pub fn run(path: &Path, ci: bool, check: bool, json: bool) -> anyhow::Result<()> {
    let repository = repository_root(&path.canonicalize()?);
    for file in plan_init(path, ci)? {
        if json {
            println!("{}", serde_json::to_string(&file)?);
        } else {
            let word = format!("{:?}", file.disposition).to_lowercase();
            println!("{word:>9}  {}  ({})", file.path, file.detail);
        }
        if let Some(content) = file.content.filter(|_| !check) {
            let target = path.join(&file.path);
            anyhow::ensure!(
                is_inside(&repository, &target),
                "{} resolves outside the repository",
                file.path
            );
            if let Some(parent) = target.parent() {
                fs::create_dir_all(parent)?;
            }
            fs::write(&target, content)?;
        }
    }
    if !json && !check {
        println!("\nNext: cargo baseline check");
    }
    Ok(())
}
