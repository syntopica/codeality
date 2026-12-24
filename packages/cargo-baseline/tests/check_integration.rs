#![allow(clippy::unwrap_used, clippy::expect_used)]

use std::path::Path;
use std::process::Command;

#[test]
fn check_flags_fixture_project() {
    let fixture = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/bad-crate");
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .env("CI", "1")
        .args(["baseline", "check"])
        .arg(&fixture)
        .output()
        .expect("binary runs");
    let stdout = String::from_utf8_lossy(&out.stdout);
    assert!(!out.status.success());
    assert!(stdout.contains("error[no-inline-sql]"));
    assert!(stdout.contains("error[one-primary-unit]"));
    assert!(stdout.contains("tip[rusqlite]"));
}

#[test]
fn check_reads_cargo_integration_tests_for_sql_only() {
    let fixture = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/bad-crate");
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .env("CI", "1")
        .args(["baseline", "check"])
        .arg(&fixture)
        .output()
        .expect("binary runs");
    let stdout = String::from_utf8_lossy(&out.stdout);

    // The fixture's tests/integration.rs holds an inline CREATE TABLE and two
    // `#[test]` fns. The SQL is reported; the second fn is not.
    assert!(stdout.contains("tests/integration.rs:4: error[no-inline-sql]"));
    assert!(!stdout.contains("tests/integration.rs:11: error[one-primary-unit]"));
}

/// `check` on a workspace of `crates`, each with two units in one file.
fn check_workspace(root_manifest: &str, crates: &[&str], config: &str) -> String {
    let dir = tempfile::tempdir().expect("temp dir");
    let write = |path: String, text: &str| {
        let path = dir.path().join(path);
        std::fs::create_dir_all(path.parent().expect("a parent")).expect("create dir");
        std::fs::write(path, text).expect("write fixture");
    };
    write("Cargo.toml".into(), root_manifest);
    write("baseline.toml".into(), config);
    for path in crates {
        let name = path.replace('/', "-");
        let manifest = format!("[package]\nname = {name:?}\n");
        write(format!("{path}/Cargo.toml"), &manifest);
        write(format!("{path}/src/lib.rs"), "mod store;\n");
        let source = "pub fn store() {}\npub fn other() {}\n";
        write(format!("{path}/src/store.rs"), source);
    }
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .env("CI", "1")
        .args(["baseline", "check"])
        .current_dir(dir.path())
        .output()
        .expect("binary runs");
    String::from_utf8(out.stdout).expect("utf-8")
}

#[test]
fn check_scans_exactly_the_members_cargo_reports() {
    let crates = ["crates/app-a", "crates/old", "crates/app-b"];
    let pattern = "[workspace]\nmembers = [\"crates/app-*\"]\n[workspace.lints.clippy]\n";
    let exclude = "[workspace]\nmembers = [\"crates/*\"]\nexclude = [\"crates/old\"]\n\
                   [workspace.lints.clippy]\n";
    for manifest in [pattern, exclude] {
        let stdout = check_workspace(manifest, &crates, "");
        for member in ["a", "b"] {
            let path = format!("./crates/app-{member}");
            assert!(
                stdout.contains(&format!("{path}/src/store.rs:2: error[one-primary-unit]")),
                "{stdout}"
            );
            assert!(
                stdout.contains(&format!("{path}/Cargo.toml:1: error[lints-inheritance]")),
                "{stdout}"
            );
        }
        assert!(!stdout.contains("crates/old"), "{stdout}");
    }
}

/// A crate named `one`, made of `files`, which may bring its own manifest.
fn crate_of(files: &[(&str, &str)]) -> tempfile::TempDir {
    let dir = tempfile::tempdir().expect("temp dir");
    let manifest = ("Cargo.toml", "[package]\nname = \"one\"\n");
    for (path, text) in [&manifest].into_iter().chain(files) {
        let path = dir.path().join(path);
        std::fs::create_dir_all(path.parent().expect("a parent")).expect("create dir");
        std::fs::write(path, text).expect("write fixture");
    }
    dir
}

/// `check` started in `dir`.
fn check_in(dir: &Path) -> Command {
    let mut command = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"));
    command.env("CI", "1").args(["baseline", "check"]);
    command.current_dir(dir);
    command
}

/// `check` on one crate made of `files`.
fn check_crate(files: &[(&str, &str)]) -> String {
    let dir = crate_of(files);
    let out = check_in(dir.path()).output().expect("binary runs");
    String::from_utf8(out.stdout).expect("utf-8")
}

#[test]
fn check_has_no_production_findings_for_a_test_file_behind_a_path_attribute() {
    let tests = "#[test]\nfn first() {}\n#[test]\nfn second() {}\n";
    let declare = |cfg: &str| {
        check_crate(&[
            (
                "src/lib.rs",
                &format!("{cfg}#[path = \"store_tests.rs\"]\nmod tests;\n"),
            ),
            ("src/store_tests.rs", tests),
        ])
    };
    let stdout = declare("#[cfg(test)]\n");
    assert!(stdout.contains("0 errors"), "{stdout}");
    let stdout = declare("");
    assert!(stdout.contains("store_tests.rs:3: error"), "{stdout}");
}

#[test]
fn check_reads_a_source_module_named_target() {
    let stdout = check_crate(&[
        ("src/lib.rs", "mod target;\n"),
        ("src/target/mod.rs", "mod thing;\n"),
        (
            "src/target/thing.rs",
            "pub fn thing() {}\npub fn other() {}\n",
        ),
        ("target/debug/out.rs", "pub fn a() {}\npub fn b() {}\n"),
    ]);
    assert!(
        stdout.contains("./src/target/thing.rs:2: error[one-primary-unit]"),
        "{stdout}"
    );
    assert!(stdout.contains("1 errors"), "{stdout}");
}

#[test]
fn check_skips_lints_inheritance_when_it_is_disabled() {
    let manifest = "[workspace]\nmembers = [\"a\"]\n[workspace.lints.clippy]\n";
    let stdout = check_workspace(manifest, &["a"], "");
    assert!(stdout.contains("error[lints-inheritance]"), "{stdout}");
    let disabled = "disabled_rules = [\"lints-inheritance\"]\n";
    let stdout = check_workspace(manifest, &["a"], disabled);
    assert!(!stdout.contains("lints-inheritance"), "{stdout}");
    assert!(stdout.contains("error[one-primary-unit]"), "{stdout}");
}

#[cfg(unix)]
#[test]
fn check_keeps_its_verdict_when_the_reader_closes_the_pipe() {
    use std::os::fd::OwnedFd;
    use std::os::unix::net::UnixStream;

    for (source, code) in [("pub fn a() {}\npub fn b() {}\n", 1), ("", 0)] {
        let dir = crate_of(&[("src/lib.rs", source)]);
        let (reader, writer) = UnixStream::pair().expect("a pair");
        drop(reader);
        let out = check_in(dir.path())
            .stdout(OwnedFd::from(writer))
            .stderr(std::process::Stdio::piped())
            .spawn()
            .and_then(std::process::Child::wait_with_output)
            .expect("binary runs");
        let stderr = String::from_utf8_lossy(&out.stderr);
        assert_eq!(out.status.code(), Some(code), "{stderr}");
        assert_eq!(stderr, "");
    }
}

#[test]
fn check_rejects_a_disabled_name_that_no_rule_or_tip_has() {
    for (config, expected) in [
        (
            "disabled_rules = [\"one-primary-units\"]\n",
            "`one-primary-units` is not a rule; the rules are max-file-lines, ",
        ),
        (
            "disabled_rules = [\"rusqlite\"]\n",
            "goes in `disabled_tips`",
        ),
        (
            "disabled_tips = [\"nope\"]\n",
            "`nope` is not a tip; the tips are rusqlite, ",
        ),
    ] {
        let dir = crate_of(&[("src/lib.rs", ""), ("baseline.toml", config)]);
        let out = check_in(dir.path()).output().expect("binary runs");
        let stderr = String::from_utf8_lossy(&out.stderr);
        assert_eq!(out.status.code(), Some(1), "{stderr}");
        assert!(stderr.contains(expected), "{stderr}");
    }
}

/// A workspace with the members `m` and `n`, each with two units in a file.
/// The root allows it, and asks its members to inherit the lints.
fn workspace_that_allows_two_units(extra: &[(&str, &str)]) -> tempfile::TempDir {
    let two = "pub fn store() {}\npub fn other() {}\n";
    let root = "[workspace]\nmembers = [\"m\", \"n\"]\n[workspace.lints.clippy]\n";
    let mut files = vec![
        ("Cargo.toml", root),
        ("baseline.toml", "disabled_rules = [\"one-primary-unit\"]\n"),
        ("m/Cargo.toml", "[package]\nname = \"m\"\n"),
        ("m/src/lib.rs", "mod store;\n"),
        ("m/src/store.rs", two),
        ("n/Cargo.toml", "[package]\nname = \"n\"\n"),
        ("n/src/lib.rs", ""),
    ];
    files.extend(extra);
    crate_of(&files)
}

/// The names of the rules in `error[..]` lines that name `file`.
fn errors_in(out: &std::process::Output, file: &str) -> Vec<String> {
    String::from_utf8_lossy(&out.stdout)
        .lines()
        .filter(|line| line.contains(file))
        .filter_map(|line| Some(line.split_once("error[")?.1.split(']').next()?.to_owned()))
        .collect()
}

#[test]
fn check_in_a_member_follows_the_configuration_of_the_workspace() {
    let dir = workspace_that_allows_two_units(&[]);
    let root = check_in(dir.path()).output().expect("binary runs");
    assert_eq!(errors_in(&root, "m/"), ["lints-inheritance"], "{root:?}");
    let stamp = |path: &str| dir.path().join(path).join(".baseline-versions.json");
    let member = check_in(&dir.path().join("m"))
        .env("CI", "")
        .output()
        .expect("binary runs");
    assert_eq!(
        errors_in(&member, "./"),
        ["lints-inheritance"],
        "{member:?}"
    );
    assert!(stamp("").is_file());
    assert!(!stamp("m").exists());
}

#[test]
fn check_in_a_member_with_its_own_configuration_keeps_it() {
    let own = ("m/baseline.toml", "max_file_lines = 1\n");
    let dir = workspace_that_allows_two_units(&[own]);
    let member = check_in(&dir.path().join("m"))
        .env("CI", "")
        .output()
        .expect("binary runs");
    let mut errors = errors_in(&member, "./");
    errors.sort();
    assert_eq!(errors, ["max-file-lines", "one-primary-unit"], "{member:?}");
    assert!(dir.path().join("m/.baseline-versions.json").is_file());

    let root = check_in(dir.path()).output().expect("binary runs");
    assert_eq!(errors_in(&root, "m/"), ["lints-inheritance"], "{root:?}");
    let stderr = String::from_utf8_lossy(&root.stderr);
    assert!(
        stderr.contains("m/baseline.toml is not read here"),
        "{stderr}"
    );
    assert!(!stderr.contains("n/baseline.toml"), "{stderr}");
}

/// `pub fn all`, which returns an SQL literal on line 2.
const SQL: &str = include_str!("fixtures/inline_sql.rs.txt");

#[test]
fn check_reads_a_library_and_a_binary_outside_src() {
    // Below a directory called `tests`: only the crate's own directories
    // decide what is test scope.
    let dir = crate_of(&[
        (
            "tests/one/Cargo.toml",
            "[package]\nname = \"one\"\n[lib]\npath = \"lib/core.rs\"\n[workspace]\n",
        ),
        (
            "tests/one/lib/core.rs",
            "#[cfg(test)]\nmod cases;\nmod store;\n",
        ),
        (
            "tests/one/lib/cases.rs",
            "#[test]\nfn a() {}\n#[test]\nfn b() {}\n",
        ),
        (
            "tests/one/lib/store.rs",
            "pub fn store() {}\npub fn other() {}\n",
        ),
        ("tests/one/lib/all.rs", SQL),
        (
            "tests/one/lib/other/Cargo.toml",
            "[package]\nname = \"other\"\n",
        ),
        ("tests/one/lib/other/all.rs", SQL),
    ]);
    let out = check_in(dir.path())
        .arg("tests/one")
        .output()
        .expect("binary runs");
    assert_eq!(
        errors_in(&out, "lib/store.rs:2"),
        ["one-primary-unit"],
        "{out:?}"
    );
    assert_eq!(
        errors_in(&out, "lib/all.rs:2"),
        ["no-inline-sql"],
        "{out:?}"
    );
    assert_eq!(errors_in(&out, "").len(), 2, "{out:?}");

    let with_main = format!("{SQL}fn main() {{}}\n");
    let stdout = check_crate(&[
        (
            "Cargo.toml",
            "[package]\nname = \"one\"\n[[bin]]\nname = \"one\"\npath = \"main.rs\"\n",
        ),
        ("main.rs", "mod all;\nmod inner;\nfn main() {}\n"),
        ("all.rs", SQL),
        ("inner/mod.rs", "mod deep;\n"),
        ("inner/deep.rs", SQL),
        ("loose.rs", SQL),
        ("build.rs", &with_main),
        ("examples/show.rs", &with_main),
    ]);
    assert!(
        stdout.contains("./all.rs:2: error[no-inline-sql]"),
        "{stdout}"
    );
    assert!(
        stdout.contains("./inner/deep.rs:2: error[no-inline-sql]"),
        "{stdout}"
    );
    assert!(
        stdout.contains("inner/deep.rs:1: error[file-matches-item]"),
        "{stdout}"
    );
    assert!(stdout.contains("baseline: 3 errors"), "{stdout}");
}

#[test]
fn check_reads_a_target_beside_other_code_through_its_modules_only() {
    let bin = |path: &str| {
        format!(
            "[package]\nname = \"one\"\n[[bin]]\nname = \"one\"\npath = {path:?}\n[workspace]\n"
        )
    };
    let main = "mod all;\nfn main() {}\n";
    let dir = crate_of(&[
        ("a/Cargo.toml", &bin("../shared/main.rs")),
        ("shared/main.rs", main),
        ("shared/all.rs", SQL),
        ("shared/loose.rs", SQL),
        ("b/Cargo.toml", &bin("examples/main.rs")),
        ("b/examples/main.rs", main),
        ("b/examples/all.rs", SQL),
        ("b/examples/loose.rs", SQL),
    ]);
    for (path, file) in [("a", "shared/all.rs"), ("b", "examples/all.rs")] {
        let out = check_in(&dir.path().join(path))
            .output()
            .expect("binary runs");
        assert_eq!(errors_in(&out, file), ["no-inline-sql"], "{out:?}");
        assert_eq!(errors_in(&out, "").len(), 1, "{out:?}");
    }
}

#[test]
fn check_passes_without_a_library_and_fails_without_its_file() {
    let example = ("examples/show.rs", "fn main() {}\npub fn other() {}\n");
    let stdout = check_crate(&[example]);
    assert!(stdout.contains("0 errors"), "{stdout}");

    let lib = |path: &str| format!("[package]\nname = \"one\"\n[lib]\npath = {path:?}\n");
    let stdout = check_crate(&[("Cargo.toml", &lib("gen/lib.rs"))]);
    assert!(
        stdout.contains("./gen/lib.rs:1: error[parse-error]"),
        "{stdout}"
    );

    // Generated code is not the author's to fix.
    let generated = ("target/gen/lib.rs", SQL);
    let stdout = check_crate(&[("Cargo.toml", &lib("target/gen/lib.rs")), generated]);
    assert!(stdout.contains("0 errors"), "{stdout}");
    let dir = crate_of(&[
        ("Cargo.toml", "[workspace]\nmembers = [\"a\"]\n"),
        ("a/Cargo.toml", &lib("../target/gen/lib.rs")),
        generated,
    ]);
    let out = check_in(dir.path()).output().expect("binary runs");
    assert!(out.status.success(), "{out:?}");
}

#[cfg(unix)]
#[test]
fn check_reads_a_linked_src_once() {
    let dir = crate_of(&[
        ("Cargo.toml", "[package]\nname = \"one\"\n"),
        ("code/lib.rs", "mod store;\n"),
        ("code/store.rs", "pub fn store() {}\npub fn other() {}\n"),
    ]);
    std::os::unix::fs::symlink("code", dir.path().join("src")).expect("link");
    let out = check_in(dir.path()).output().expect("binary runs");
    assert_eq!(errors_in(&out, "").len(), 1, "{out:?}");
}

#[test]
fn check_reports_a_broken_file_below_tests_only_when_cargo_compiles_it() {
    let broken = "fn main() { let = ; }\n";
    let errors = |files: &[(&str, &str)]| {
        let dir = crate_of(&[&[("src/lib.rs", "")], files].concat());
        let out = check_in(dir.path()).output().expect("binary runs");
        errors_in(&out, "")
    };
    let runs_cases = ("tests/ui.rs", "#[test]\nfn ui() {}\n");
    let case_with_module = ("tests/ui/ok.rs", "mod bad;\nfn main() {}\n");
    assert!(errors(&[runs_cases, ("tests/ui/bad.rs", broken), case_with_module]).is_empty());

    let common = ("tests/common/mod.rs", broken);
    for files in [
        &[("tests/x.rs", broken)][..],
        &[("tests/x/main.rs", broken)],
        &[("tests/x.rs", "mod common;\n"), common],
        &[
            ("tests/x/main.rs", "mod deep;\n"),
            ("tests/x/deep.rs", "mod down;\n"),
            ("tests/x/deep/down.rs", broken),
        ],
        &[("src/ui.rs", broken)],
    ] {
        assert_eq!(errors(files), ["parse-error"], "{files:?}");
    }
}

#[cfg(unix)]
#[test]
fn check_names_the_linked_directories_it_does_not_read() {
    let dir = crate_of(&[
        ("src/lib.rs", "mod shared;\nmod linked;\n"),
        ("shared/mod.rs", "mod thing;\n"),
        ("shared/thing.rs", "pub fn a() {}\npub fn b() {}\n"),
        ("assets/logo.svg", ""),
        ("linked.rs", "pub fn a() {}\npub fn linked() {}\n"),
    ]);
    for (target, link) in [
        ("../shared", "src/shared"),
        ("../assets", "src/assets"),
        ("../linked.rs", "src/linked.rs"),
    ] {
        std::os::unix::fs::symlink(target, dir.path().join(link)).expect("link");
    }
    let run = || check_in(dir.path()).output().expect("binary runs");
    let out = run();
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(
        stderr.contains("./src/shared is a linked directory"),
        "{stderr}"
    );
    assert_eq!(stderr.lines().count(), 1, "{stderr}");
    // The linked file is read, and the notice is no error.
    assert_eq!(
        errors_in(&out, "").len(),
        errors_in(&out, "linked.rs").len()
    );
    std::fs::write(dir.path().join("linked.rs"), "pub fn linked() {}\n").expect("write");
    assert!(run().status.success());
}

#[test]
fn check_takes_the_directories_of_a_crate_without_src_from_the_crate() {
    let manifest = "[package]\nname = \"app\"\n[lib]\npath = \"lib/lib.rs\"\n[workspace]\n";
    let command = "#[tauri::command]\npub async fn greet() {}\n";
    let dir = crate_of(&[
        ("src/lib.rs", ""),
        ("commands/app/Cargo.toml", manifest),
        ("commands/app/lib/lib.rs", "mod commands;\nmod greet;\n"),
        ("commands/app/lib/greet.rs", command),
        ("commands/app/lib/commands/mod.rs", "mod greet;\n"),
        ("commands/app/lib/commands/greet.rs", command),
    ]);
    let out = check_in(dir.path())
        .arg("commands/app")
        .output()
        .expect("binary runs");
    let misplaced = errors_in(&out, "lib/greet.rs");
    assert_eq!(misplaced, ["tauri-command-placement"], "{out:?}");
    assert_eq!(errors_in(&out, "").len(), 1, "{out:?}");
}

#[test]
fn check_leaves_a_library_root_the_name_the_manifest_gives_it() {
    let item = "mod part;\npub struct Engine;\n";
    let dir = crate_of(&[
        (
            "Cargo.toml",
            "[package]\nname = \"one\"\n[lib]\npath = \"src/core.rs\"\n",
        ),
        ("src/core.rs", item),
        ("src/part.rs", "pub struct Piece;\n"),
    ]);
    let out = check_in(dir.path()).output().expect("binary runs");
    assert_eq!(errors_in(&out, "core.rs"), [""; 0], "{out:?}");
    // A module still follows its item.
    assert_eq!(errors_in(&out, "part.rs"), ["file-matches-item"], "{out:?}");
}
