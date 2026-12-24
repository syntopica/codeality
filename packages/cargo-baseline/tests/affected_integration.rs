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

/// A manifest of a package called `name`, with `rest` after its first table.
fn package(name: &str, rest: &str) -> String {
    format!("[package]\nname = {name:?}\nversion = \"0.1.0\"\n{rest}")
}

/// The first line of the plan for `ws` once `changed` is a new or other file.
fn headline_after(dir: &Path, changed: &str) -> String {
    write(dir, changed, "// changed\n");
    let printed = plan(dir, "ws");
    git(dir, &["checkout", "-q", "."]);
    git(dir, &["clean", "-qfd"]);
    printed.lines().next().unwrap_or_default().to_owned()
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

#[test]
fn a_glob_reaches_above_the_workspace_only_with_two_dots() {
    for (config, expected) in [
        (
            "affected_map = [{ when = \"../proto/**\", to = [\"a\"] }]\n",
            "1 package(s): a",
        ),
        (
            "affected_widen = [\"../proto/*.proto\"]\n",
            "whole workspace (../proto/a.proto matches an affected_widen glob)",
        ),
        (
            "affected_widen = [\"**/*.proto\"]\naffected_map = []\n",
            "no package reached",
        ),
    ] {
        let dir = repository(&[
            ("ws/Cargo.toml", "[workspace]\nmembers = [\"a\"]\n"),
            ("ws/baseline.toml", config),
            ("ws/a/Cargo.toml", "[package]\nname = \"a\"\n"),
            ("ws/a/src/lib.rs", ""),
        ]);
        write(dir.path(), "proto/a.proto", "");
        let printed = plan(dir.path(), "ws");
        assert!(printed.contains(expected), "{config}: {printed}");
    }
}

#[test]
fn an_invalid_glob_fails_before_any_file_changes() {
    for config in [
        "affected_widen = [\"sql/[\"]\n",
        "affected_map = [{ when = \"sql/[\", to = [\"a\"] }]\n",
    ] {
        let dir = repository(&[
            ("Cargo.toml", "[package]\nname = \"a\"\n"),
            ("baseline.toml", config),
            ("src/lib.rs", ""),
        ]);
        let out = run_plan(dir.path(), "", &[]);
        assert!(!out.status.success(), "{out:?}");
        let stderr = String::from_utf8_lossy(&out.stderr);
        assert!(stderr.contains("invalid glob `sql/[`"), "{stderr}");
        let check = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
            .args(["baseline", "check"])
            .arg(dir.path())
            .env("CI", "1")
            .output()
            .expect("binary runs");
        assert!(!check.status.success(), "{check:?}");
    }
}

#[test]
fn path_dependencies_outside_the_workspace_are_traced() {
    let dir = repository(&[
        (
            "ws/Cargo.toml",
            "[workspace]\nmembers = [\"a\", \"b\", \"c\"]\nexclude = [\"old\"]\n\
             [workspace.dependencies]\nshared = { path = \"../shared\" }\n",
        ),
        (
            "ws/a/Cargo.toml",
            &package("a", "[dependencies]\nshared = { workspace = true }\n"),
        ),
        ("ws/a/src/lib.rs", ""),
        (
            "ws/b/Cargo.toml",
            &package("b", "[dependencies]\na = { path = \"../a\" }\n"),
        ),
        ("ws/b/src/lib.rs", ""),
        (
            "ws/c/Cargo.toml",
            &package("c", "[build-dependencies]\nold = { path = \"../old\" }\n"),
        ),
        ("ws/c/src/lib.rs", ""),
        ("ws/old/Cargo.toml", &package("old", "")),
        ("ws/old/src/lib.rs", ""),
        (
            "shared/Cargo.toml",
            &package("shared", "[dependencies]\ndeep = { path = \"../deep\" }\n"),
        ),
        ("shared/src/lib.rs", ""),
        ("deep/Cargo.toml", &package("deep", "")),
        ("deep/src/lib.rs", ""),
        ("loose/src/lib.rs", ""),
    ]);
    let after = |changed: &str| headline_after(dir.path(), changed);
    assert_eq!(after("shared/src/lib.rs"), "affected: 2 package(s): a, b");
    assert_eq!(after("deep/src/lib.rs"), "affected: 2 package(s): a, b");
    assert_eq!(after("ws/old/src/lib.rs"), "affected: 1 package(s): c");
    assert_eq!(after("ws/c/src/lib.rs"), "affected: 1 package(s): c");
    for nothing in ["docs/a.md", "ws/docs/a.md", "loose/src/lib.rs"] {
        assert!(after(nothing).contains("no package reached"), "{nothing}");
    }

    // A crate the repository's own workspace does not list builds as a
    // dependency, and Cargo refuses to describe it.
    write(
        dir.path(),
        "Cargo.toml",
        "[workspace]\nexclude = [\"ws\"]\n",
    );
    git(dir.path(), &["add", "."]);
    git(dir.path(), &["commit", "-q", "-m", "a workspace above"]);
    assert_eq!(after("deep/src/lib.rs"), "affected: 2 package(s): a, b");
    assert!(after("docs/a.md").contains("no package reached"));
}

#[test]
fn a_patched_crate_reaches_the_packages_that_name_it_or_need_it() {
    let lock = "version = 4\n\
        [[package]]\nname = \"a\"\nversion = \"0.1.0\"\ndependencies = [\"itoa\"]\n\
        [[package]]\nname = \"b\"\nversion = \"0.1.0\"\ndependencies = [\"json 1.0.0\"]\n\
        [[package]]\nname = \"json\"\nversion = \"1.0.0\"\ndependencies = [\"ryu\"]\n";
    let dir = repository(&[
        (
            "ws/Cargo.toml",
            "[workspace]\nmembers = [\"a\", \"b\", \"c\", \"itoa\"]\n[patch.crates-io]\n\
             itoa = { path = \"itoa\" }\nryu = { path = \"../ryu\" }\n",
        ),
        ("ws/Cargo.lock", lock),
        (
            "ws/a/Cargo.toml",
            &package("a", "[dependencies]\nitoa = \"0.1\"\n"),
        ),
        ("ws/a/src/lib.rs", ""),
        (
            "ws/b/Cargo.toml",
            &package("b", "[dependencies]\njson = \"1\"\n"),
        ),
        ("ws/b/src/lib.rs", ""),
        ("ws/c/Cargo.toml", &package("c", "")),
        ("ws/c/src/lib.rs", ""),
        ("ws/itoa/Cargo.toml", &package("itoa", "")),
        ("ws/itoa/src/lib.rs", ""),
        ("ryu/Cargo.toml", &package("ryu", "")),
        ("ryu/src/lib.rs", ""),
    ]);
    let after = |changed: &str| headline_after(dir.path(), changed);
    assert_eq!(
        after("ws/itoa/src/lib.rs"),
        "affected: 2 package(s): a, itoa"
    );
    assert_eq!(after("ryu/src/lib.rs"), "affected: 1 package(s): b");
}

#[test]
fn a_change_in_a_submodule_selects_the_crates_below_it() {
    let vendor = repository(&[
        ("x/Cargo.toml", &package("x", "")),
        ("x/src/lib.rs", ""),
        ("README.md", ""),
    ]);
    let dir = repository(&[
        (
            "ws/Cargo.toml",
            "[workspace]\nmembers = [\"a\", \"vendor/x\"]\n",
        ),
        ("ws/a/Cargo.toml", &package("a", "")),
        ("ws/a/src/lib.rs", ""),
    ]);
    let from = vendor.path().to_str().expect("utf-8");
    let add = ["-c", "protocol.file.allow=always", "submodule", "--quiet"];
    git(
        dir.path(),
        &[&add[..], &["add", from, "ws/vendor"]].concat(),
    );
    git(dir.path(), &["commit", "-q", "-m", "add the submodule"]);
    write(dir.path(), "ws/vendor/x/src/lib.rs", "// changed\n");
    let printed = plan(dir.path(), "ws");
    assert!(printed.contains("1 package(s): x\n"), "{printed}");
}

#[test]
fn a_glob_sees_the_files_of_a_changed_submodule() {
    let proto = repository(&[("v1/a.proto", ""), ("README.md", "")]);
    for (config, expected) in [
        (
            "affected_map = [{ when = \"proto/**\", to = [\"a\"] }]\n",
            "1 package(s): a",
        ),
        (
            "affected_widen = [\"proto/**/*.proto\"]\n",
            "whole workspace (proto matches an affected_widen glob)",
        ),
        (
            "affected_widen = [\"proto/**/*.sql\", \"**/.git\"]\n",
            "no package reached",
        ),
    ] {
        let dir = repository(&[
            ("ws/Cargo.toml", "[workspace]\nmembers = [\"a\"]\n"),
            ("ws/baseline.toml", config),
            ("ws/a/Cargo.toml", &package("a", "")),
            ("ws/a/src/lib.rs", ""),
        ]);
        let from = proto.path().to_str().expect("utf-8");
        let add = ["-c", "protocol.file.allow=always", "submodule", "--quiet"];
        git(dir.path(), &[&add[..], &["add", from, "ws/proto"]].concat());
        git(dir.path(), &["commit", "-q", "-m", "add the submodule"]);
        write(dir.path(), "ws/proto/v1/a.proto", "// changed\n");
        let printed = plan(dir.path(), "ws");
        assert!(printed.contains(expected), "{config}: {printed}");
    }
}
