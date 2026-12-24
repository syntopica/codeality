use std::fs;
use std::path::Path;

use super::ensure_writable::ensure_writable;
use super::{plan_init, repository_root};
use crate::engine::print_lines::print_lines;

/// `cargo baseline init`: prints the plan, one JSON object per line under
/// `json`, and writes it unless `check`. A plan that cannot be made (an
/// unreadable Cargo.toml) or carried out (a target outside the repository) is
/// an error before anything is written.
pub fn run(path: &Path, ci: bool, check: bool, json: bool) -> anyhow::Result<()> {
    let repository = repository_root(&path.canonicalize()?);
    let planned = plan_init(path, ci)?;
    for file in planned.iter().filter(|file| file.content.is_some()) {
        ensure_writable(&repository, path, &file.path)?;
    }
    let lines = planned
        .iter()
        .map(|file| {
            if json {
                return serde_json::to_string(file);
            }
            let word = format!("{:?}", file.disposition).to_lowercase();
            Ok(format!("{word:>9}  {}  ({})", file.path, file.detail))
        })
        .collect::<Result<Vec<_>, _>>()?;
    // What stdout answers waits until the files are written: a plan is carried
    // out whole, whoever reads about it.
    let printed = print_lines(lines);
    for file in planned.iter().filter(|_| !check) {
        if let Some(content) = &file.content {
            let target = path.join(&file.path);
            if let Some(parent) = target.parent() {
                fs::create_dir_all(parent)?;
            }
            fs::write(&target, content)?;
        }
    }
    printed?;
    if !json && !check {
        print_lines(["\nNext: cargo baseline check"])?;
    }
    Ok(())
}
