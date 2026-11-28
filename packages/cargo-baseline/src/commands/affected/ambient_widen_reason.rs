use std::path::Path;

/// Why a changed file can reach every test without any dependency edge, or
/// None: the lockfile, the root manifest, a build script, cargo's config, the
/// toolchain pin or an env file. The last three also count when they sit in a
/// directory above the workspace root, which they still govern.
pub fn ambient_widen_reason(file: &Path, root: &Path) -> Option<String> {
    let name = file.file_name()?.to_str()?;
    let parent = file.parent()?;
    let shown = file.strip_prefix(root).unwrap_or(file).display();
    let in_root = parent == root;
    let wide = if matches!(name, "Cargo.lock" | "Cargo.toml") {
        in_root
    } else if name == "build.rs" {
        file.starts_with(root)
    } else if matches!(name, "config" | "config.toml") && parent.ends_with(".cargo") {
        parent.parent().is_some_and(|dir| root.starts_with(dir))
    } else if name.starts_with("rust-toolchain") || name.starts_with(".env") {
        root.starts_with(parent)
    } else {
        false
    };
    wide.then(|| format!("{shown} can reach every test"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reason(file: &str) -> Option<String> {
        ambient_widen_reason(Path::new(file), Path::new("/w/app"))
    }

    #[test]
    fn root_files_widen() {
        assert!(reason("/w/app/Cargo.lock").is_some());
        assert!(reason("/w/app/Cargo.toml").is_some());
        assert!(reason("/w/app/build.rs").is_some());
        assert!(reason("/w/app/.cargo/config.toml").is_some());
        assert!(reason("/w/app/rust-toolchain.toml").is_some());
        assert!(reason("/w/app/.env.test").is_some());
    }

    #[test]
    fn member_manifest_does_not_widen_but_member_build_script_does() {
        assert!(reason("/w/app/crates/a/Cargo.toml").is_none());
        assert!(reason("/w/app/crates/a/build.rs").is_some());
    }

    #[test]
    fn config_above_the_root_widens_and_beside_it_does_not() {
        assert!(reason("/w/.cargo/config.toml").is_some());
        assert!(reason("/w/other/.cargo/config.toml").is_none());
        assert!(reason("/w/rust-toolchain").is_some());
    }

    #[test]
    fn sources_do_not_widen() {
        assert!(reason("/w/app/src/lib.rs").is_none());
    }
}
