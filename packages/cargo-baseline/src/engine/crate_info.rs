use std::path::{Path, PathBuf};

use anyhow::Context;

use super::read_workspace_packages::read_workspace_packages;
use super::relative_path::relative_path;

/// A crate or a workspace root as `check` sees it. `member_roots` holds the
/// members Cargo reports, the root package included, as paths under `root`.
pub struct CrateInfo {
    pub root: PathBuf,
    pub manifest: toml::Value,
    pub is_workspace_root: bool,
    pub member_roots: Vec<PathBuf>,
}

impl CrateInfo {
    pub fn load(dir: &Path) -> anyhow::Result<Self> {
        let manifest_path = dir.join("Cargo.toml");
        let raw = std::fs::read_to_string(&manifest_path)
            .with_context(|| format!("reading {}", manifest_path.display()))?;
        let manifest: toml::Value =
            toml::from_str(&raw).with_context(|| format!("parsing {}", manifest_path.display()))?;

        let is_workspace_root = manifest.get("workspace").is_some();

        let mut member_roots = Vec::new();
        if is_workspace_root {
            let root = dir.canonicalize()?;
            for package in read_workspace_packages(dir)? {
                member_roots.push(dir.join(relative_path(&root, &package.dir)));
            }
            member_roots.sort();
        }

        Ok(Self {
            root: dir.to_path_buf(),
            manifest,
            is_workspace_root,
            member_roots,
        })
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    /// Writes a workspace of packages at `crates`, loads it and returns the
    /// member directories relative to the root.
    fn members(root_manifest: &str, crates: &[(&str, &str)]) -> Vec<String> {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join("Cargo.toml"), root_manifest).unwrap();
        for (path, extra) in crates {
            let name = path.replace(['/', '.'], "_");
            let member = dir.path().join(path);
            std::fs::create_dir_all(member.join("src")).unwrap();
            std::fs::write(member.join("src/lib.rs"), "").unwrap();
            if *path != "." {
                let manifest = format!("[package]\nname=\"{name}\"\n{extra}");
                std::fs::write(member.join("Cargo.toml"), manifest).unwrap();
            }
        }
        let info = CrateInfo::load(dir.path()).unwrap();
        info.member_roots
            .iter()
            .map(|root| root.strip_prefix(dir.path()).unwrap().display().to_string())
            .collect()
    }

    #[test]
    fn expands_a_pattern_with_text_around_the_star() {
        let crates = [("crates/app-a", ""), ("crates/app-b", ""), ("crates/x", "")];
        let got = members("[workspace]\nmembers=[\"crates/app-*\"]\n", &crates);
        assert_eq!(got, ["crates/app-a", "crates/app-b"]);
    }

    #[test]
    fn leaves_out_an_excluded_crate() {
        let got = members(
            "[workspace]\nmembers=[\"crates/*\"]\nexclude=[\"crates/old\"]\n",
            &[("crates/a", ""), ("crates/old", "")],
        );
        assert_eq!(got, ["crates/a"]);
    }

    #[test]
    fn includes_the_root_package_and_its_path_dependencies() {
        let got = members(
            "[package]\nname=\"root\"\n[dependencies]\nb={path=\"b\"}\n[workspace]\n",
            &[
                (".", ""),
                ("b", "[dependencies]\nc={path=\"../c\"}\n"),
                ("c", ""),
            ],
        );
        assert_eq!(got, ["", "b", "c"]);
    }

    #[test]
    fn a_workspace_cargo_cannot_read_is_an_error() {
        let dir = tempfile::tempdir().unwrap();
        let manifest = "[workspace]\nmembers=[\"gone\"]\n";
        std::fs::write(dir.path().join("Cargo.toml"), manifest).unwrap();
        assert!(CrateInfo::load(dir.path()).is_err());
    }
}
