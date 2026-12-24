use std::path::Path;

use anyhow::Context;

use super::format_upgrade_notice::format_upgrade_notice;
use super::parse_changelog::parse_changelog;
use super::parse_version::parse_version;
use super::read_version_stamp::read_version_stamp;
use super::write_version_stamp::write_version_stamp;

const PACKAGE: &str = "cargo-baseline";
const STAMP_FILE: &str = ".baseline-versions.json";
const LINK: &str =
    "https://github.com/syntopica/codeality/blob/main/packages/cargo-baseline/CHANGELOG.md";

/// Compares `installed` with the version recorded in `.baseline-versions.json`
/// and records it. Returns the `changelog` sections in between, every
/// `### Action required` first, or None when nothing was upgraded. With
/// `read_only` (under CI) nothing is written, so a pipeline cannot swallow a
/// notice a person has not seen. A stamp that cannot be read is an error and is
/// never replaced.
pub fn upgrade_notice(
    project_root: &Path,
    changelog: &str,
    installed: &str,
    read_only: bool,
) -> anyhow::Result<Option<String>> {
    let path = project_root.join(STAMP_FILE);
    let stamp = read_version_stamp(&path)?;
    let recorded = stamp.get(PACKAGE).cloned();
    if !read_only && recorded.as_deref() != Some(installed) {
        write_version_stamp(&path, stamp, PACKAGE, installed)
            .context("could not record the version")?;
    }
    let Some(old_text) = recorded else {
        return Ok(None);
    };
    let (Some(old), Some(new)) = (parse_version(&old_text), parse_version(installed)) else {
        return Ok(None);
    };
    if new <= old {
        return Ok(None);
    }
    let mut sections: Vec<_> = parse_changelog(changelog)
        .into_iter()
        .filter(|section| old < section.version && section.version <= new)
        .collect();
    sections.sort_by_key(|section| std::cmp::Reverse(section.version));
    // Print the parsed numbers, never the recorded text: a committed stamp is
    // untrusted input and could carry terminal escape sequences.
    let show = |(a, b, c): (u64, u64, u64)| format!("{a}.{b}.{c}");
    Ok(Some(format_upgrade_notice(
        PACKAGE,
        &show(old),
        &show(new),
        &sections,
        LINK,
    )))
}

#[cfg(test)]
mod tests {
    #![allow(clippy::unwrap_used)]
    use super::{STAMP_FILE, upgrade_notice};

    const CHANGELOG: &str = "## Unreleased\n\n- soon\n\n## 0.3.0\n\n### Action required\n\n- Rename a.toml.\n\n### Changed\n\n- Faster.\n\n## 0.2.1\n\n- Patch.\n\n## 0.2.0\n\n- Old.\n";

    fn project(stamp: Option<&str>) -> tempfile::TempDir {
        let dir = tempfile::tempdir().unwrap();
        if let Some(text) = stamp {
            std::fs::write(dir.path().join(STAMP_FILE), text).unwrap();
        }
        dir
    }

    #[test]
    fn prints_action_required_first_then_releases_passed_once() {
        let dir = project(Some(r#"{"cargo-baseline":"0.2.0"}"#));
        let notice = upgrade_notice(dir.path(), CHANGELOG, "0.3.0", false)
            .unwrap()
            .unwrap();
        assert!(notice.find("ACTION REQUIRED") < notice.find("Changes"));
        assert!(notice.contains("Rename a.toml."));
        assert!(notice.contains("Patch."));
        assert!(!notice.contains("Old."));
        assert!(!notice.contains("soon"));
        assert!(
            upgrade_notice(dir.path(), CHANGELOG, "0.3.0", false)
                .unwrap()
                .is_none()
        );
    }

    #[test]
    fn first_run_records_without_a_notice_and_keeps_other_entries() {
        let dir = project(Some(r#"{"syntopica-codeality-py":"0.2.6"}"#));
        assert!(
            upgrade_notice(dir.path(), CHANGELOG, "0.3.0", false)
                .unwrap()
                .is_none()
        );
        let text = std::fs::read_to_string(dir.path().join(STAMP_FILE)).unwrap();
        assert!(text.contains("\"cargo-baseline\": \"0.3.0\""));
        assert!(text.contains("syntopica-codeality-py"));
    }

    #[test]
    fn a_stamp_that_cannot_be_read_is_kept_and_named() {
        let conflict = "{\n<<<<<<< HEAD\n  \"cargo-baseline\": \"0.2.0\",\n=======\n  \"cargo-baseline\": \"0.2.1\",\n>>>>>>> topic\n  \"syntopica-codeality-py\": \"0.2.6\"\n}\n";
        for text in [conflict, "", "[]", r#"{"syntopica-codeality-py":3}"#] {
            let dir = project(Some(text));
            let error = upgrade_notice(dir.path(), CHANGELOG, "0.3.0", false).unwrap_err();
            assert!(error.to_string().contains(STAMP_FILE));
            let kept = std::fs::read_to_string(dir.path().join(STAMP_FILE)).unwrap();
            assert_eq!(kept, text);
        }
    }

    #[test]
    fn read_only_never_writes() {
        let dir = project(Some(r#"{"cargo-baseline":"0.2.0"}"#));
        assert!(
            upgrade_notice(dir.path(), CHANGELOG, "0.3.0", true)
                .unwrap()
                .is_some()
        );
        let text = std::fs::read_to_string(dir.path().join(STAMP_FILE)).unwrap();
        assert!(text.contains("0.2.0"));
    }

    #[test]
    fn never_prints_raw_stamp_text() {
        let dir = project(Some(r#"{"cargo-baseline":"0.2.0\u001b]0;pwned\u0007"}"#));
        let notice = upgrade_notice(dir.path(), CHANGELOG, "0.3.0", true)
            .unwrap()
            .unwrap();
        assert!(!notice.contains('\u{1b}'));
        assert!(notice.contains("0.2.0 -> 0.3.0"));
    }

    #[test]
    fn downgrade_is_silent() {
        let dir = project(Some(r#"{"cargo-baseline":"0.3.0"}"#));
        assert!(
            upgrade_notice(dir.path(), CHANGELOG, "0.2.0", false)
                .unwrap()
                .is_none()
        );
    }
}
