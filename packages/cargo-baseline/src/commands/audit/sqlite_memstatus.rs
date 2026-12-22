use std::path::Path;

use crate::engine::diagnostic::Diagnostic;
use crate::engine::severity::Severity;

/// An observation when the workspace compiles SQLite itself and leaves its
/// memory statistics on. Every allocation then takes one process-wide mutex,
/// so tests that each open a database wait for each other on every core.
pub fn sqlite_memstatus(root: &Path) -> Option<Diagnostic> {
    let lock = std::fs::read_to_string(root.join("Cargo.lock")).ok()?;
    let lock: toml::Table = lock.parse().ok()?;
    // Only a bundled build makes libsqlite3-sys depend on the C compiler and
    // read LIBSQLITE3_FLAGS.
    let bundled = lock.get("package")?.as_array()?.iter().any(|package| {
        package.get("name").and_then(toml::Value::as_str) == Some("libsqlite3-sys")
            && package
                .get("dependencies")
                .and_then(toml::Value::as_array)
                .is_some_and(|all| all.iter().any(|name| name.as_str() == Some("cc")))
    });
    let configured = root.ancestors().any(|dir| {
        ["config.toml", "config"].iter().any(|file| {
            std::fs::read_to_string(dir.join(".cargo").join(file))
                .is_ok_and(|text| text.contains("SQLITE_DEFAULT_MEMSTATUS"))
        })
    });
    (bundled && !configured).then(|| Diagnostic {
        path: root.join("Cargo.toml"),
        line: 1,
        rule: "sqlite-memstatus",
        severity: Severity::Observation,
        message: "SQLite is compiled with memory statistics, so every allocation takes a global mutex and parallel tests queue for it; set LIBSQLITE3_FLAGS = \"-DSQLITE_DEFAULT_MEMSTATUS=0\" under [env] in .cargo/config.toml unless you call sqlite3_memory_used".into(),
    })
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn workspace(dependencies: &str) -> tempfile::TempDir {
        let dir = tempfile::tempdir().unwrap();
        let lock = format!(
            "[[package]]\nname = \"libsqlite3-sys\"\nversion = \"0.38.0\"\ndependencies = [{dependencies}]\n"
        );
        std::fs::write(dir.path().join("Cargo.lock"), lock).unwrap();
        dir
    }

    #[test]
    fn a_compiled_sqlite_is_reported_until_the_flag_is_set() {
        let dir = workspace("\"cc\", \"pkg-config\"");
        assert!(sqlite_memstatus(dir.path()).is_some());
        let root = dir.path().join("src-tauri");
        std::fs::create_dir_all(&root).unwrap();
        std::fs::copy(dir.path().join("Cargo.lock"), root.join("Cargo.lock")).unwrap();
        std::fs::create_dir_all(dir.path().join(".cargo")).unwrap();
        std::fs::write(
            dir.path().join(".cargo/config.toml"),
            "[env]\nLIBSQLITE3_FLAGS = \"-DSQLITE_DEFAULT_MEMSTATUS=0\"\n",
        )
        .unwrap();
        assert!(sqlite_memstatus(&root).is_none());
    }

    #[test]
    fn a_system_sqlite_or_none_is_not_reported() {
        assert!(sqlite_memstatus(workspace("\"pkg-config\"").path()).is_none());
        assert!(sqlite_memstatus(tempfile::tempdir().unwrap().path()).is_none());
    }
}
