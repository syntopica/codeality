use std::path::Path;

use crate::engine::diagnostic::Diagnostic;
use crate::engine::severity::Severity;

/// An observation when the root manifest leaves `[profile.dev] debug` unset:
/// the default is full debug info, and the Cargo performance guide recommends
/// `line-tables-only` for faster builds when no debugger is attached.
pub fn dev_debug_info(root: &Path, manifest_text: &str) -> Option<Diagnostic> {
    let manifest: toml::Table = manifest_text.parse().ok()?;
    let is_root = manifest.contains_key("workspace") || manifest.contains_key("package");
    let debug_set = manifest
        .get("profile")
        .and_then(|profile| profile.get("dev"))
        .is_some_and(|dev| dev.get("debug").is_some());
    (is_root && !debug_set).then(|| Diagnostic {
        path: root.join("Cargo.toml"),
        line: 1,
        rule: "dev-debug-info",
        severity: Severity::Observation,
        message: "[profile.dev] debug is unset, so builds keep full debug info; `debug = \"line-tables-only\"` builds faster if you do not step through a debugger".into(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flags_a_manifest_without_the_setting() {
        let found = dev_debug_info(Path::new("/w"), "[package]\nname = \"a\"\n");
        assert!(found.is_some());
    }

    #[test]
    fn accepts_any_explicit_setting() {
        let text = "[package]\nname = \"a\"\n[profile.dev]\ndebug = \"line-tables-only\"\n";
        assert!(dev_debug_info(Path::new("/w"), text).is_none());
    }

    #[test]
    fn ignores_text_that_is_not_a_manifest() {
        assert!(dev_debug_info(Path::new("/w"), "not = [toml").is_none());
    }
}
