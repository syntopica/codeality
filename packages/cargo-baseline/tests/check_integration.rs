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
