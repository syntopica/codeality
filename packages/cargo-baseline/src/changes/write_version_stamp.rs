use std::collections::BTreeMap;
use std::io::Write;
use std::path::Path;

use super::create_temporary::create_temporary;

/// Records `name: version`, keeping the entries other tools wrote. A stamp that
/// is a symlink or not a regular file is left alone, so a committed link can
/// never redirect the write. The file is replaced by renaming a temporary one.
pub fn write_version_stamp(
    path: &Path,
    mut stamp: BTreeMap<String, String>,
    name: &str,
    version: &str,
) -> anyhow::Result<()> {
    if let Ok(metadata) = std::fs::symlink_metadata(path) {
        if !metadata.file_type().is_file() {
            return Ok(());
        }
    }
    stamp.insert(name.to_string(), version.to_string());
    let mut text = serde_json::to_string_pretty(&stamp)?;
    text.push('\n');
    let (temporary, mut file) = create_temporary(path)?;
    if let Err(error) = file.write_all(text.as_bytes()) {
        let _ = std::fs::remove_file(&temporary);
        return Err(error.into());
    }
    drop(file);
    if let Err(error) = std::fs::rename(&temporary, path) {
        let _ = std::fs::remove_file(&temporary);
        return Err(error.into());
    }
    Ok(())
}

#[cfg(all(test, unix))]
mod tests {
    #![allow(clippy::unwrap_used)]
    use std::collections::BTreeMap;

    use super::write_version_stamp;

    #[test]
    fn refuses_a_symlinked_stamp_and_leaves_the_target_alone() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("target.json");
        std::fs::write(&target, "{}").unwrap();
        let link = dir.path().join(".baseline-versions.json");
        std::os::unix::fs::symlink(&target, &link).unwrap();
        write_version_stamp(&link, BTreeMap::new(), "cargo-baseline", "0.3.0").unwrap();
        assert_eq!(std::fs::read_to_string(&target).unwrap(), "{}");
        assert!(
            std::fs::symlink_metadata(&link)
                .unwrap()
                .file_type()
                .is_symlink()
        );
    }

    #[test]
    fn never_writes_through_a_symlink_at_the_old_temporary_name() {
        let dir = tempfile::tempdir().unwrap();
        let stamp = dir.path().join(".baseline-versions.json");
        let target = dir.path().join("victim.txt");
        std::fs::write(&target, "keep").unwrap();
        let planted = dir.path().join(format!(
            ".baseline-versions.json.{}.tmp",
            std::process::id()
        ));
        std::os::unix::fs::symlink(&target, &planted).unwrap();
        write_version_stamp(&stamp, BTreeMap::new(), "cargo-baseline", "0.3.0").unwrap();
        assert_eq!(std::fs::read_to_string(&target).unwrap(), "keep");
        assert!(std::fs::read_to_string(&stamp).unwrap().contains("0.3.0"));
    }
}
