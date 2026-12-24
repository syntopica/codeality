#![allow(clippy::unwrap_used, clippy::expect_used)]

use std::path::Path;
use std::process::Command;

fn audit(project: &Path) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "audit"])
        .arg(project)
        .output()
        .expect("binary runs");
    assert!(out.status.success(), "{out:?}");
    String::from_utf8(out.stdout).expect("utf-8")
}

#[test]
fn the_observations_from_a_member_are_those_of_the_workspace() {
    let dir = tempfile::tempdir().expect("temp dir");
    for (path, text) in [
        (
            "Cargo.toml",
            "[workspace]\nmembers = [\"a\"]\n[profile.dev]\ndebug = \"line-tables-only\"\n",
        ),
        (
            "lefthook.yml",
            "pre-push:\n  commands:\n    t:\n      run: cargo test --workspace\n",
        ),
        ("a/Cargo.toml", "[package]\nname = \"a\"\n"),
        ("a/src/lib.rs", ""),
    ] {
        let path = dir.path().join(path);
        std::fs::create_dir_all(path.parent().expect("a parent")).expect("create dir");
        std::fs::write(path, text).expect("write fixture");
    }
    let from_root = audit(dir.path());
    assert!(from_root.contains("hook-runs-suite"), "{from_root}");
    assert!(!from_root.contains("dev-debug-info"), "{from_root}");
    assert_eq!(audit(&dir.path().join("a")), from_root);
}
