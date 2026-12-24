#![allow(clippy::unwrap_used, clippy::expect_used)]

use std::path::Path;
use std::process::{Command, Output};

/// A workspace of two members whose tests only pass with the directory and the
/// environment Cargo gives them.
fn workspace(second_test: &str) -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let write = |path: &str, text: &str| {
        let path = dir.path().join(path);
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(path, text).unwrap();
    };
    write(
        "Cargo.toml",
        "[workspace]\nmembers = [\"a\", \"b\"]\nresolver = \"3\"\n",
    );
    for name in ["a", "b"] {
        write(
            &format!("{name}/Cargo.toml"),
            &format!("[package]\nname = \"{name}\"\nversion = \"0.1.0\"\nedition = \"2024\"\n"),
        );
    }
    write(".cargo/config.toml", "[env]\nFROM_CONFIG = \"yes\"\n");
    write(
        "a/src/lib.rs",
        "/// ```\n/// assert_eq!(a::one(), 1);\n/// ```\npub fn one() -> u8 { 1 }\n",
    );
    write(
        "a/tests/place.rs",
        "#[test]\nfn place() {\n    let dir = std::env::current_dir().unwrap();\n    \
         assert!(dir.ends_with(\"a\"));\n    \
         assert_eq!(std::env::var(\"CARGO_MANIFEST_DIR\").unwrap(), env!(\"CARGO_MANIFEST_DIR\"));\n    \
         assert_eq!(std::env::var(\"FROM_CONFIG\").unwrap(), \"yes\");\n}\n\
         #[test]\n#[ignore]\nfn skipped() {}\n",
    );
    write("b/src/lib.rs", "");
    write("b/tests/second.rs", second_test);
    dir
}

fn run_test(root: &Path, args: &[&str]) -> Output {
    run_test_with(root, args, &[])
}

fn run_test_with(root: &Path, args: &[&str], env: &[(&str, &str)]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "test"])
        .arg(root)
        .args(args)
        .env("CARGO_TARGET_DIR", root.join("target"))
        .envs(env.iter().copied())
        .output()
        .expect("binary runs")
}

#[test]
fn runs_every_binary_where_cargo_would_and_adds_the_counts_up() {
    let dir = workspace("#[test]\nfn second() {}\n");
    let out = run_test(dir.path(), &[]);
    let stdout = String::from_utf8_lossy(&out.stdout);
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{stdout}{stderr}");
    assert!(
        stdout.contains("4 test binaries") && stdout.contains("2 passed; 0 failed; 1 ignored"),
        "{stdout}"
    );
    assert!(stdout.contains("a::place"), "{stdout}");
    assert!(stdout.contains("Doc-tests") || stderr.contains("Doc-tests"));
}

#[test]
fn counts_the_binaries_whatever_the_terminal_settings_of_cargo() {
    let dir = workspace("#[test]\nfn second() {}\n");
    for (name, value) in [
        ("CARGO_TERM_COLOR", "always"),
        ("CARGO_TERM_QUIET", "true"),
        ("CARGO_TERM_VERBOSE", "true"),
    ] {
        let out = run_test_with(dir.path(), &[], &[(name, value)]);
        let stdout = String::from_utf8_lossy(&out.stdout);
        let stderr = String::from_utf8_lossy(&out.stderr);
        assert!(out.status.success(), "{name}: {stdout}{stderr}");
        assert!(
            stdout.contains("4 test binaries") && stdout.contains("2 passed; 0 failed; 1 ignored"),
            "{name}: {stdout}"
        );
    }
}

#[test]
fn a_failure_shows_its_output_and_does_not_stop_the_others() {
    let dir = workspace("#[test]\nfn second() { panic!(\"told you\") }\n");
    let out = run_test(dir.path(), &["--jobs", "1"]);
    let stdout = String::from_utf8_lossy(&out.stdout);
    assert!(!out.status.success());
    assert!(
        stdout.contains("told you") && stdout.contains("FAIL"),
        "{stdout}"
    );
    assert!(stdout.contains("1 passed; 1 failed; 1 ignored"), "{stdout}");
    assert!(String::from_utf8_lossy(&out.stderr).contains("failed: b::second"));
}

#[test]
fn a_test_filter_is_refused() {
    let dir = workspace("");
    let out = run_test(dir.path(), &["--", "--test", "place"]);
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("build flags only"));
}

/// The helper runs while `b/stay` exists, for a minute at most, and leaves
/// `b/late` when nobody stopped it.
#[cfg(unix)]
#[test]
fn a_helper_that_outlives_its_test_does_not_hold_up_the_run() {
    let helper = "i=0; while [ -e stay ] && [ $i -lt 60 ]; do sleep 1; i=$((i+1)); done; \
                  if [ -e stay ]; then touch late; fi";
    let dir = workspace(&format!(
        "fn helper() {{ std::process::Command::new(\"sh\").args([\"-c\", {helper:?}]).spawn().unwrap(); }}\n\
         #[test]\nfn passes() {{ helper(); }}\n\
         #[test]\nfn fails() {{ helper(); panic!(\"told you\") }}\n"
    ));
    let stay = dir.path().join("b/stay");
    std::fs::write(&stay, "").unwrap();
    let out = run_test(dir.path(), &[]);
    let late = dir.path().join("b/late").exists();
    std::fs::remove_file(&stay).unwrap();
    let stdout = String::from_utf8_lossy(&out.stdout);
    assert!(!late, "waited for the helper: {stdout}");
    assert!(!out.status.success(), "{stdout}");
    assert!(stdout.contains("told you"), "{stdout}");
    assert!(stdout.contains("2 passed; 1 failed; 1 ignored"), "{stdout}");
}
