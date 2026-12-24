#![allow(clippy::unwrap_used, clippy::expect_used)]

use std::path::Path;
use std::process::{Command, Output};

fn git(dir: &Path, args: &[&str]) {
    let out = Command::new("git")
        .args(["-c", "user.name=t", "-c", "user.email=t@example.com"])
        .args(["-c", "commit.gpgsign=false"])
        .args(args)
        .current_dir(dir)
        .env_remove("GIT_DIR")
        .env_remove("GIT_WORK_TREE")
        .env_remove("GIT_INDEX_FILE")
        .output()
        .expect("git runs");
    assert!(out.status.success(), "{out:?}");
}

/// `affected --plan` for `project`, with `options`.
fn run_plan(root: &Path, project: &str, options: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "affected", "--plan"])
        .args(options)
        .arg(root.join(project))
        .output()
        .expect("binary runs")
}

/// The plan `affected` prints when it is started for `project`.
fn plan(root: &Path, project: &str) -> String {
    let out = run_plan(root, project, &[]);
    assert!(out.status.success(), "{out:?}");
    String::from_utf8(out.stdout).expect("utf-8")
}

/// Writes `text` at `path` below `root`.
fn write(root: &Path, path: &str, text: &str) {
    let path = root.join(path);
    std::fs::create_dir_all(path.parent().expect("a parent")).expect("create dir");
    std::fs::write(path, text).expect("write fixture");
}

/// A repository with `files` committed.
fn repository(files: &[(&str, &str)]) -> tempfile::TempDir {
    let dir = tempfile::tempdir().expect("temp dir");
    for (path, text) in files {
        write(dir.path(), path, text);
    }
    git(dir.path(), &["init", "-q", "-b", "trunk"]);
    git(dir.path(), &["add", "."]);
    git(dir.path(), &["commit", "-q", "-m", "init"]);
    dir
}

/// A committed workspace of two members, below the top of its repository.
fn workspace() -> tempfile::TempDir {
    repository(&[
        ("app/Cargo.toml", "[workspace]\nmembers = [\"crates/*\"]\n"),
        ("app/Cargo.lock", "version = 4\n"),
        ("app/baseline.toml", "affected_widen = [\"sql/**\"]\n"),
        ("app/crates/a/Cargo.toml", "[package]\nname = \"a\"\n"),
        ("app/crates/a/src/lib.rs", ""),
        ("app/crates/b/Cargo.toml", "[package]\nname = \"b\"\n"),
        ("app/crates/b/src/lib.rs", ""),
    ])
}

#[test]
fn the_plan_from_a_member_is_the_plan_from_the_root() {
    for (changed, expected) in [
        ("app/Cargo.lock", "Cargo.lock can reach every test"),
        ("app/Cargo.toml", "Cargo.toml can reach every test"),
        (
            "app/sql/new.sql",
            "sql/new.sql matches an affected_widen glob",
        ),
        ("app/crates/b/src/lib.rs", "b"),
        ("app/crates/a/Cargo.toml", "a"),
        ("README.md", "no package reached"),
    ] {
        let dir = workspace();
        let file = dir.path().join(changed);
        std::fs::create_dir_all(file.parent().expect("a parent")).expect("create dir");
        let text = std::fs::read_to_string(&file).unwrap_or_default();
        std::fs::write(&file, format!("{text}\n")).expect("change");
        let from_root = plan(dir.path(), "app");
        assert!(from_root.contains(expected), "{changed}: {from_root}");
        assert_eq!(plan(dir.path(), "app/crates/a"), from_root, "{changed}");
        assert_eq!(plan(dir.path(), "app/crates/a/src"), from_root, "{changed}");
    }
}

#[test]
fn a_base_that_names_a_directory_is_read_as_a_revision() {
    let dir = workspace();
    write(dir.path(), "develop/note.md", "");
    write(dir.path(), "app/crates/a/src/lib.rs", "// changed\n");
    git(dir.path(), &["add", "."]);
    git(dir.path(), &["commit", "-q", "-m", "change a"]);

    let out = run_plan(dir.path(), "app", &["--base", "develop"]);
    assert!(!out.status.success(), "{out:?}");
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(
        stderr.contains("git cannot diff against develop"),
        "{stderr}"
    );

    git(dir.path(), &["branch", "develop", "HEAD~1"]);
    let out = run_plan(dir.path(), "app", &["--base", "develop"]);
    assert!(out.status.success(), "{out:?}");
    let stdout = String::from_utf8_lossy(&out.stdout);
    assert!(stdout.contains("1 package(s): a"), "{stdout}");
}
