#![allow(clippy::unwrap_used, clippy::expect_used)]

use std::fs;
use std::process::Command;

#[test]
fn init_creates_assets_with_ci() {
    let temp_dir = std::env::temp_dir().join("bl-init-creates-assets-ci");
    // Clean up before test
    fs::remove_dir_all(&temp_dir).ok();
    fs::create_dir_all(&temp_dir).expect("create temp dir");

    // Run init with --ci
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(&temp_dir)
        .arg("--ci")
        .output()
        .expect("binary runs");

    assert!(out.status.success(), "init command should succeed");

    // Check that all asset files exist
    assert!(
        temp_dir.join("baseline.toml").exists(),
        "baseline.toml should exist"
    );
    assert!(
        temp_dir.join("clippy.toml").exists(),
        "clippy.toml should exist"
    );
    assert!(
        temp_dir.join("rustfmt.toml").exists(),
        "rustfmt.toml should exist"
    );
    assert!(
        temp_dir.join("deny.toml").exists(),
        "deny.toml should exist"
    );
    assert!(
        temp_dir.join("rust-toolchain.toml").exists(),
        "rust-toolchain.toml should exist"
    );
    assert!(
        temp_dir.join("workspace-lints.toml").exists(),
        "workspace-lints.toml should exist"
    );
    assert!(
        temp_dir.join(".github/workflows/baseline.yml").exists(),
        ".github/workflows/baseline.yml should exist with --ci"
    );
}

#[test]
fn init_skips_existing_files() {
    let temp_dir = std::env::temp_dir().join("bl-init-skips-existing");
    // Clean up before test
    fs::remove_dir_all(&temp_dir).ok();
    fs::create_dir_all(&temp_dir).expect("create temp dir");

    // Create a pre-existing baseline.toml with custom content
    let baseline_path = temp_dir.join("baseline.toml");
    let custom_content = "# Custom baseline.toml\nmax_file_lines = 999\n";
    fs::write(&baseline_path, custom_content).expect("write custom baseline.toml");

    // Run init
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(&temp_dir)
        .output()
        .expect("binary runs");

    assert!(out.status.success(), "init command should succeed");

    // Check that custom content is preserved
    let content = fs::read_to_string(&baseline_path).expect("read baseline.toml");
    assert_eq!(
        content, custom_content,
        "baseline.toml should not be overwritten"
    );

    // Clean up
    fs::remove_dir_all(&temp_dir).ok();
}

/// Runs `cargo baseline init` in a fresh project that holds `files`.
fn init_in(files: &[(&str, &str)], project: &str, args: &[&str]) -> (tempfile::TempDir, String) {
    let root = tempfile::tempdir().expect("temp dir");
    for (path, text) in files {
        let target = root.path().join(path);
        fs::create_dir_all(target.parent().expect("a parent")).expect("create dir");
        fs::write(target, text).expect("write fixture");
    }
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(root.path().join(project))
        .args(args)
        .output()
        .expect("binary runs");
    assert!(out.status.success(), "{out:?}");
    (root, String::from_utf8(out.stdout).expect("utf-8"))
}

#[test]
fn init_check_json_writes_nothing() {
    let (root, stdout) = init_in(
        &[
            (".git/HEAD", ""),
            ("src-tauri/Cargo.toml", "[package]\nname = \"a\"\n"),
            ("src-tauri/clippy.toml", "# own\n"),
        ],
        "src-tauri",
        &["--ci", "--check", "--json"],
    );
    let plan: Vec<serde_json::Value> = stdout
        .lines()
        .map(|line| serde_json::from_str(line).expect("JSON line"))
        .collect();
    let find = |path: &str| plan.iter().find(|file| file["path"] == path).expect(path);
    assert_eq!(find("baseline.toml")["disposition"], "create");
    assert_eq!(find("clippy.toml")["disposition"], "unchanged");
    let manifest = find("Cargo.toml")["content"].as_str().expect("content");
    assert!(manifest.starts_with("[package]\nname = \"a\"\n"));
    assert!(manifest.contains("[lints.clippy]"));
    assert!(!manifest.contains("[workspace"));
    let workflow = find("../.github/workflows/baseline.yml")["content"]
        .as_str()
        .expect("content");
    assert!(workflow.contains("working-directory: \"src-tauri\""));
    assert!(workflow.contains("workspaces: \"src-tauri\""));
    assert!(workflow.contains("manifest-path: \"src-tauri/Cargo.toml\""));
    assert!(workflow.contains(concat!("cargo-baseline-v", env!("CARGO_PKG_VERSION"))));
    assert!(!root.path().join("src-tauri/baseline.toml").exists());
}

#[test]
fn init_adds_the_lints_once() {
    let files = [
        (
            "Cargo.toml",
            "[workspace]\nmembers = [\"crates/*\"]\nexclude = [\"crates/old\"]\n",
        ),
        ("crates/a/Cargo.toml", "[package]\nname = \"a\"\n"),
        ("crates/a/src/lib.rs", ""),
        ("crates/old/Cargo.toml", "[package]\nname = \"old\"\n"),
        (".github/workflows/ci.yml", "run: cargo baseline check\n"),
    ];
    let (root, _) = init_in(&files, ".", &["--ci"]);
    let read = |path: &str| fs::read_to_string(root.path().join(path)).expect("read");
    assert!(read("Cargo.toml").contains("[workspace.lints.clippy]"));
    assert!(read("crates/a/Cargo.toml").ends_with("[lints]\nworkspace = true\n"));
    assert!(!read("crates/old/Cargo.toml").contains("lints"));
    assert!(!root.path().join("workspace-lints.toml").exists());
    assert!(!root.path().join(".github/workflows/baseline.yml").exists());

    let before = read("Cargo.toml");
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(root.path())
        .output()
        .expect("binary runs");
    assert!(out.status.success());
    assert_eq!(read("Cargo.toml"), before);
}

/// `cargo metadata` on `root`, which fails when a member inherits a lint table
/// the workspace does not have.
fn assert_cargo_reads(root: &std::path::Path) {
    let out = Command::new("cargo")
        .args(["metadata", "--no-deps", "--format-version", "1"])
        .current_dir(root)
        .output()
        .expect("cargo runs");
    assert!(out.status.success(), "{out:?}");
}

#[test]
fn init_writes_the_root_manifest_once_when_it_is_a_member() {
    for dot in [".", "./", "crates/.."] {
        let root =
            format!("[package]\nname = \"root\"\n[workspace]\nmembers = [{dot:?}, \"crates/a\"]\n");
        let (dir, stdout) = init_in(
            &[
                ("Cargo.toml", root.as_str()),
                ("src/lib.rs", ""),
                ("crates/a/Cargo.toml", "[package]\nname = \"a\"\n"),
                ("crates/a/src/lib.rs", ""),
            ],
            ".",
            &[],
        );
        assert_eq!(stdout.matches("Cargo.toml").count(), 2, "{dot}: {stdout}");
        let text = fs::read_to_string(dir.path().join("Cargo.toml")).expect("read");
        assert!(text.contains("[workspace.lints.clippy]"), "{dot}: {text}");
        assert_eq!(text.matches("[lints]").count(), 1, "{dot}: {text}");
        assert_cargo_reads(dir.path());
    }
}

#[test]
fn init_adds_the_lints_to_every_member_cargo_has() {
    let a = "[package]\nname = \"app-a\"\n[dependencies]\nshared = { path = \"../../shared\" }\n";
    let (dir, _) = init_in(
        &[
            (
                "Cargo.toml",
                "[package]\nname = \"root\"\n[dependencies]\napp-a = { path = \"crates/app-a\" }\n\
                 [workspace]\nmembers = [\"crates/app-*\"]\nexclude = [\"crates/old\"]\n",
            ),
            ("src/lib.rs", ""),
            ("crates/app-a/Cargo.toml", a),
            ("crates/app-a/src/lib.rs", ""),
            ("crates/old/Cargo.toml", "[package]\nname = \"old\"\n"),
            ("crates/old/src/lib.rs", ""),
            ("shared/Cargo.toml", "[package]\nname = \"shared\"\n"),
            ("shared/src/lib.rs", ""),
        ],
        ".",
        &[],
    );
    let read = |path: &str| fs::read_to_string(dir.path().join(path)).expect("read");
    assert!(read("crates/app-a/Cargo.toml").contains("[lints]"));
    assert!(read("shared/Cargo.toml").contains("[lints]"));
    assert!(!read("crates/old/Cargo.toml").contains("[lints]"));
    assert_cargo_reads(dir.path());
}

#[cfg(unix)]
#[test]
fn init_writes_nothing_outside_the_repository() {
    // Cargo refuses the same package under two names, so one run for each.
    writes_nothing_outside(|_| "linked".to_owned());
    writes_nothing_outside(|outside| outside.to_string_lossy().into_owned());
}

#[cfg(unix)]
fn writes_nothing_outside(member: impl Fn(&std::path::Path) -> String) {
    let outside = tempfile::tempdir().expect("temp dir");
    let root = tempfile::tempdir().expect("temp dir");
    let manifest = outside.path().join("Cargo.toml");
    fs::create_dir(outside.path().join("src")).expect("create dir");
    fs::write(outside.path().join("src/lib.rs"), "").expect("write fixture");
    // Cargo compares the resolved path, and the temp dir of macOS is a link.
    let workspace = root.path().canonicalize().expect("resolve");
    fs::write(
        &manifest,
        format!("[package]\nname = \"o\"\nworkspace = {workspace:?}\n"),
    )
    .expect("write fixture");
    std::os::unix::fs::symlink(outside.path(), root.path().join("linked")).expect("link");
    std::os::unix::fs::symlink(outside.path().join("gone"), root.path().join("clippy.toml"))
        .expect("link");
    let member = member(outside.path());
    fs::write(
        root.path().join("Cargo.toml"),
        format!("[workspace]\nmembers = [{member:?}]\n"),
    )
    .expect("write fixture");
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(root.path())
        .output()
        .expect("binary runs");
    assert!(out.status.success(), "{out:?}");
    assert!(
        !fs::read_to_string(&manifest)
            .expect("read")
            .contains("lints")
    );
    assert!(!outside.path().join("gone").exists());
}

/// The configuration files init writes, by the names it reports.
const CONFIGS: [&str; 4] = [
    "clippy.toml",
    "rustfmt.toml",
    "deny.toml",
    "rust-toolchain.toml",
];

#[test]
fn init_leaves_a_config_under_another_name_in_charge() {
    for (own, shipped) in [
        (".deny.toml", "deny.toml"),
        (".cargo/deny.toml", "deny.toml"),
        (".config/deny.toml", "deny.toml"),
        (".clippy.toml", "clippy.toml"),
        (".rustfmt.toml", "rustfmt.toml"),
        ("rust-toolchain", "rust-toolchain.toml"),
    ] {
        let (root, stdout) = init_in(&[(own, "# own\n")], ".", &[]);
        assert!(!root.path().join(shipped).exists(), "{own}: {stdout}");
        assert!(
            stdout.contains(&format!("unchanged  {own}  (exists)")),
            "{own}: {stdout}"
        );
        for other in CONFIGS.iter().filter(|name| **name != shipped) {
            assert!(root.path().join(other).exists(), "{own}: {stdout}");
        }
    }
}

#[test]
fn init_does_not_hide_the_config_of_a_parent_directory() {
    let mut files: Vec<(&str, &str)> = CONFIGS.map(|name| (name, "# own\n")).to_vec();
    files.extend([
        ("baseline.toml", ""),
        ("apps/one/Cargo.toml", "[package]\nname = \"one\"\n"),
    ]);
    // Without a repository around it the parent directory is not the project's.
    let (root, _) = init_in(&files, "apps/one", &[]);
    assert!(root.path().join("apps/one/deny.toml").exists());

    files.push((".git/HEAD", ""));
    let (root, stdout) = init_in(&files, "apps/one", &[]);
    for name in CONFIGS {
        assert!(!root.path().join("apps/one").join(name).exists(), "{name}");
        assert!(stdout.contains(&format!("unchanged  ../../{name}")));
    }
    // cargo-baseline reads baseline.toml only where it is started.
    assert!(root.path().join("apps/one/baseline.toml").exists());
}

#[test]
fn init_leaves_the_lint_table_to_paste_only_when_a_person_has_to() {
    let own = "[workspace.lints.clippy]\nunwrap_used = \"warn\"\n";
    let whole = include_str!("../assets/workspace-lints.toml");
    for (lints, left) in [("", false), (own, true), (whole, false)] {
        let root = format!("[workspace]\nmembers = [\"a\"]\n{lints}");
        let member = "[package]\nname = \"a\"\n";
        let files = [
            ("Cargo.toml", root.as_str()),
            ("a/Cargo.toml", member),
            ("a/src/lib.rs", ""),
        ];
        let (dir, stdout) = init_in(&files, ".", &[]);
        let pasted = dir.path().join("workspace-lints.toml");
        assert_eq!(pasted.exists(), left, "{lints}: {stdout}");
        // What the first run did, the second has no more to add to.
        let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
            .args(["baseline", "init"])
            .arg(dir.path())
            .output()
            .expect("binary runs");
        assert!(out.status.success(), "{out:?}");
        assert_eq!(pasted.exists(), left, "{lints}: {out:?}");
    }
}

#[test]
fn init_leaves_no_lint_table_to_paste_in_a_crate() {
    let package = "[package]\nname = \"a\"\n";
    let inherits = format!("{package}[lints]\nworkspace = true\n");
    let own = format!("{package}[lints.rust]\nunsafe_code = \"deny\"\n");
    for (manifest, left) in [(package, false), (&inherits, false), (&own, true)] {
        let (dir, stdout) = init_in(&[("Cargo.toml", manifest)], ".", &[]);
        let pasted = dir.path().join("workspace-lints.toml");
        assert_eq!(pasted.exists(), left, "{manifest}: {stdout}");
    }
}

#[test]
fn init_repairs_a_workspace_whose_members_inherit_a_missing_table() {
    let inherits = "[package]\nname = \"a\"\n[lints]\nworkspace = true\n";
    let files = [
        ("Cargo.toml", "[workspace]\nmembers = [\"a\", \"b\"]\n"),
        ("a/Cargo.toml", inherits),
        ("a/src/lib.rs", ""),
        ("b/Cargo.toml", "[package]\nname = \"b\"\n"),
        ("b/src/lib.rs", ""),
    ];
    let (dir, stdout) = init_in(&files, ".", &[]);
    assert!(stdout.contains("run init again"), "{stdout}");
    assert_cargo_reads(dir.path());
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(dir.path())
        .output()
        .expect("binary runs");
    assert!(out.status.success(), "{out:?}");
    let b = fs::read_to_string(dir.path().join("b/Cargo.toml")).expect("read");
    assert!(b.contains("[lints]\nworkspace = true"), "{b}");
    assert_cargo_reads(dir.path());
}

#[test]
fn init_plans_nothing_for_a_workspace_cargo_cannot_read() {
    let dir = tempfile::tempdir().expect("temp dir");
    let manifest = "[workspace]\nmembers = [\"gone\"]\n";
    fs::write(dir.path().join("Cargo.toml"), manifest).expect("write fixture");
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(dir.path())
        .output()
        .expect("binary runs");
    assert!(!out.status.success(), "{out:?}");
    assert_eq!(fs::read_dir(dir.path()).expect("read dir").count(), 1);
}

/// Runs the clippy step of the workflow init wrote into `root`.
fn run_clippy_step(root: &std::path::Path) -> std::process::Output {
    let workflow = fs::read_to_string(root.join(".github/workflows/baseline.yml")).expect("read");
    let step = workflow
        .lines()
        .find_map(|line| line.trim().strip_prefix("- run: cargo clippy "))
        .expect("a clippy step");
    Command::new("cargo")
        .arg("clippy")
        .args(step.split_whitespace())
        .current_dir(root)
        .env("CARGO_TARGET_DIR", root.join("target"))
        .output()
        .expect("cargo runs")
}

#[test]
fn the_clippy_step_names_a_dependency_no_target_uses_and_stays_green() {
    let package = "version = \"0.1.0\"\nedition = \"2024\"\n";
    let app =
        format!("[package]\nname = \"app\"\n{package}[dependencies]\nh = {{ path = \"h\" }}\n");
    let h = format!("[package]\nname = \"h\"\n{package}");
    let (dir, _) = init_in(
        &[
            ("Cargo.toml", app.as_str()),
            ("src/lib.rs", "pub fn two() -> u8 {\n    h::one() + 1\n}\n"),
            ("src/main.rs", "fn main() {\n    let _ = app::two();\n}\n"),
            ("h/Cargo.toml", h.as_str()),
            ("h/src/lib.rs", "pub fn one() -> u8 {\n    1\n}\n"),
            (
                "tests/t.rs",
                "#[test]\nfn t() {\n    assert_eq!(app::two(), 2);\n}\n",
            ),
        ],
        ".",
        &["--ci"],
    );
    let out = run_clippy_step(dir.path());
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{stderr}");

    // Cargo 1.100 reports it, once for the package and not for each target.
    let without_h = "pub fn two() -> u8 {\n    u8::from(std::env::args().count() > 0) + 1\n}\n";
    fs::write(dir.path().join("src/lib.rs"), without_h).expect("write fixture");
    let out = run_clippy_step(dir.path());
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{stderr}");
    assert!(stderr.contains("unused dependency `h`"), "{stderr}");

    let unused = "pub fn two() -> u8 {\n    let left = 1;\n    h::one() + 1\n}\n";
    fs::write(dir.path().join("src/lib.rs"), unused).expect("write fixture");
    let out = run_clippy_step(dir.path());
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(!out.status.success(), "{stderr}");
    assert!(stderr.contains("unused variable"), "{stderr}");
}

#[test]
fn the_deny_config_exempts_a_private_crate_from_the_license_field() {
    let (dir, _) = init_in(&[("Cargo.toml", "[package]\nname = \"a\"\n")], ".", &[]);
    let text = fs::read_to_string(dir.path().join("deny.toml")).expect("read");
    let deny: toml::Table = text.parse().expect("TOML");
    assert_eq!(deny["licenses"]["private"]["ignore"].as_bool(), Some(true));
    assert!(deny["licenses"]["allow"].as_array().is_some());
}

/// Runs init again, on `project` of an existing repository.
fn init_again(root: &std::path::Path, project: &str, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init"])
        .arg(root.join(project))
        .args(args)
        .output()
        .expect("binary runs");
    assert!(out.status.success(), "{out:?}");
    String::from_utf8(out.stdout).expect("utf-8")
}

#[test]
fn init_gives_every_crate_of_a_repository_its_own_workflow() {
    let one = "[package]\nname = \"one\"\n";
    let two = "[package]\nname = \"two\"\n";
    let files = [
        (".git/HEAD", ""),
        ("apps/one/Cargo.toml", one),
        ("apps/one/src/lib.rs", ""),
        ("apps/two/Cargo.toml", two),
        ("apps/two/src/lib.rs", ""),
    ];
    let (dir, _) = init_in(&files, "apps/one", &["--ci"]);
    let stdout = init_again(dir.path(), "apps/two", &["--ci"]);
    let path = ".github/workflows/baseline-apps-two.yml";
    assert!(
        stdout.contains(&format!("create  ../../{path}")),
        "{stdout}"
    );
    let text = fs::read_to_string(dir.path().join(path)).expect("read");
    assert!(text.contains("working-directory: \"apps/two\""), "{text}");

    for project in ["apps/one", "apps/two"] {
        let stdout = init_again(dir.path(), project, &["--ci"]);
        assert!(!stdout.contains("create"), "{stdout}");
        assert!(stdout.contains("already runs"), "{stdout}");
    }
    let workflows = fs::read_dir(dir.path().join(".github/workflows")).expect("read dir");
    assert_eq!(workflows.count(), 2);
}

#[test]
fn init_leaves_a_workflow_that_covers_the_project_alone() {
    let steps = |step: &str| format!("jobs:\n  a:\n    steps:\n      - {step}\n");
    let matrix = "run: cargo baseline check\n        working-directory: ${{ matrix.crate }}";
    for (step, project, covered) in [
        (matrix, "apps/two", true),
        ("run: cargo baseline check apps/two", "apps/two", true),
        ("run: cargo baseline check apps/one", "apps/two", false),
        ("run: cargo baseline check", "apps/two", false),
        ("run: cargo baseline check", "ws/member", false),
        ("run: cd ws && cargo baseline check", "ws/member", true),
        ("run: ls # TODO: add cargo baseline check", ".", false),
        ("run: cargo baseline check", ".", true),
    ] {
        let workflow = steps(step);
        let (_, stdout) = init_in(
            &[
                (".git/HEAD", ""),
                (".github/workflows/ci.yml", workflow.as_str()),
                ("apps/two/Cargo.toml", "[package]\nname = \"two\"\n"),
                ("apps/two/src/lib.rs", ""),
                ("ws/Cargo.toml", "[workspace]\nmembers = [\"member\"]\n"),
                ("ws/member/Cargo.toml", "[package]\nname = \"member\"\n"),
                ("ws/member/src/lib.rs", ""),
            ],
            project,
            &["--ci"],
        );
        let created = stdout.contains(".github/workflows/baseline.yml");
        assert_eq!(created, !covered, "{step}: {stdout}");
    }
}

/// `cargo baseline check` on `project`, its output and whether it passed.
fn check(project: &std::path::Path) -> (String, bool) {
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "check"])
        .arg(project)
        .output()
        .expect("binary runs");
    (
        String::from_utf8_lossy(&out.stdout).into_owned(),
        out.status.success(),
    )
}

#[test]
fn init_in_a_member_inherits_the_lints_of_the_workspace() {
    let root = "[workspace]\nmembers = [\"a\"]\n[workspace.lints.rust]\nunsafe_code = \"deny\"\n";
    let files = [
        ("Cargo.toml", root),
        ("baseline.toml", "max_file_lines = 99\n"),
        ("a/Cargo.toml", "[package]\nname = \"a\"\n"),
        ("a/src/lib.rs", ""),
    ];
    let (dir, stdout) = init_in(&files, "a", &[]);
    let read = |path: &str| fs::read_to_string(dir.path().join(path)).expect("read");
    assert_eq!(
        read("a/Cargo.toml"),
        "[package]\nname = \"a\"\n\n[lints]\nworkspace = true\n"
    );
    assert!(!dir.path().join("a/workspace-lints.toml").exists());
    // A second file would take the member out of the policy of the workspace.
    assert!(!dir.path().join("a/baseline.toml").exists(), "{stdout}");
    assert!(
        stdout.contains("unchanged  ../baseline.toml  (exists)"),
        "{stdout}"
    );
    assert_eq!(read("Cargo.toml"), root);
    let (report, passed) = check(dir.path());
    assert!(passed, "{report}");
}

#[test]
fn init_in_a_member_says_where_a_table_for_all_belongs() {
    let files = [
        ("Cargo.toml", "[workspace]\nmembers = [\"crates/a\"]\n"),
        ("crates/a/Cargo.toml", "[package]\nname = \"a\"\n"),
        ("crates/a/src/lib.rs", ""),
    ];
    let (dir, stdout) = init_in(&files, "crates/a", &[]);
    assert!(stdout.contains("run init in ../.. instead"), "{stdout}");
    let member = fs::read_to_string(dir.path().join("crates/a/Cargo.toml")).expect("read");
    assert!(member.contains("[lints.clippy]"), "{member}");
    assert!(dir.path().join("crates/a/baseline.toml").exists());
    assert_cargo_reads(dir.path());
}

#[test]
fn init_gives_a_crate_outside_any_workspace_the_table_itself() {
    let root = "[workspace]\nmembers = [\"a\"]\nexclude = [\"old\"]\n[workspace.lints.rust]\nunsafe_code = \"deny\"\n";
    let own_root = "[package]\nname = \"tauri\"\n[workspace]\n";
    let old = "[package]\nname = \"old\"\n";
    // Cargo refuses `stray`: the workspace above it does not list it.
    let stray = "[package]\nname = \"stray\"\n";
    for (project, manifest, header) in [
        ("old", old, "[lints.clippy]"),
        ("src-tauri", own_root, "[workspace.lints.clippy]"),
        ("stray", stray, "[lints.clippy]"),
    ] {
        let path = format!("{project}/Cargo.toml");
        let source = format!("{project}/src/lib.rs");
        let files = [
            ("Cargo.toml", root),
            ("baseline.toml", ""),
            ("a/Cargo.toml", "[package]\nname = \"a\"\n"),
            ("a/src/lib.rs", ""),
            (path.as_str(), manifest),
            (source.as_str(), ""),
        ];
        let (dir, stdout) = init_in(&files, project, &[]);
        let text = fs::read_to_string(dir.path().join(&path)).expect("read");
        assert!(text.contains(header), "{project}: {text}");
        assert!(stdout.contains("(adds the lint table)"), "{stdout}");
        assert!(dir.path().join(project).join("baseline.toml").exists());
    }
}

#[test]
fn init_leaves_a_manifest_that_cannot_take_the_table() {
    let inline = "workspace = { members = [\"a\"] }\n[package]\nname = \"root\"\n";
    let dotted = "workspace.members = [\"a\"]\npackage = { name = \"root\" }\n";
    let member = "[package]\nname = \"a\"\n";
    for (manifest, merged) in [(inline, false), (dotted, true)] {
        let files = [
            ("Cargo.toml", manifest),
            ("src/lib.rs", ""),
            ("a/Cargo.toml", member),
            ("a/src/lib.rs", ""),
        ];
        let (dir, stdout) = init_in(&files, ".", &[]);
        let read = |path: &str| fs::read_to_string(dir.path().join(path)).expect("read");
        assert_eq!(read("Cargo.toml") != manifest, merged, "{stdout}");
        assert_eq!(read("a/Cargo.toml") != member, merged, "{stdout}");
        assert_eq!(stdout.contains("by hand"), !merged, "{stdout}");
        let pasted = dir.path().join("workspace-lints.toml");
        assert_eq!(pasted.exists(), !merged, "{stdout}");
        assert_cargo_reads(dir.path());
    }
}

/// Runs init on a project it has to refuse, and returns what it said after
/// making sure that no file was written.
fn refused(root: &std::path::Path) -> String {
    let manifest = fs::read(root.join("Cargo.toml")).expect("read");
    let entries = || fs::read_dir(root).expect("read dir").count();
    let before = entries();
    let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
        .args(["baseline", "init", "--ci"])
        .arg(root)
        .output()
        .expect("binary runs");
    assert!(!out.status.success(), "{out:?}");
    assert_eq!(entries(), before);
    assert_eq!(fs::read(root.join("Cargo.toml")).expect("read"), manifest);
    String::from_utf8_lossy(&out.stderr).into_owned()
}

#[test]
fn init_reports_a_manifest_it_cannot_read() {
    let dir = tempfile::tempdir().expect("temp dir");
    let latin = b"# caf\xe9\n[package]\nname = \"a\"\n";
    fs::write(dir.path().join("Cargo.toml"), latin).expect("write fixture");
    let stderr = refused(dir.path());
    assert!(stderr.contains("cannot read"), "{stderr}");
    assert!(stderr.contains("Cargo.toml"), "{stderr}");
}

#[test]
fn init_writes_nothing_when_a_directory_is_a_file() {
    let dir = tempfile::tempdir().expect("temp dir");
    fs::write(dir.path().join("Cargo.toml"), "[package]\nname = \"a\"\n").expect("write fixture");
    fs::write(dir.path().join(".github"), "").expect("write fixture");
    let stderr = refused(dir.path());
    assert!(stderr.contains("workflows/baseline.yml"), "{stderr}");
}

#[cfg(unix)]
#[test]
fn init_writes_nothing_when_one_target_is_outside_the_repository() {
    let outside = tempfile::tempdir().expect("temp dir");
    let dir = tempfile::tempdir().expect("temp dir");
    fs::write(dir.path().join("Cargo.toml"), "[package]\nname = \"a\"\n").expect("write fixture");
    std::os::unix::fs::symlink(outside.path(), dir.path().join(".github")).expect("link");
    let stderr = refused(dir.path());
    assert!(
        stderr.contains("resolves outside the repository"),
        "{stderr}"
    );
    assert_eq!(fs::read_dir(outside.path()).expect("read dir").count(), 0);
}

#[test]
fn init_keeps_the_line_endings_of_a_manifest() {
    let crlf = "[package]\r\nname = \"a\"\r\n";
    let (dir, _) = init_in(&[("Cargo.toml", crlf)], ".", &[]);
    let text = fs::read_to_string(dir.path().join("Cargo.toml")).expect("read");
    assert!(text.starts_with(crlf) && text.contains("[lints.clippy]\r\n"));
    assert!(!text.replace("\r\n", "").contains('\n'), "{text:?}");

    // A file that mixes them keeps every line it has.
    let mixed = "[package]\r\nname = \"a\"\n";
    let (dir, _) = init_in(&[("Cargo.toml", mixed)], ".", &[]);
    let text = fs::read_to_string(dir.path().join("Cargo.toml")).expect("read");
    assert!(text.starts_with(mixed), "{text:?}");
}

#[cfg(unix)]
#[test]
fn init_writes_the_whole_plan_when_the_reader_closes_the_pipe() {
    use std::os::fd::OwnedFd;
    use std::os::unix::net::UnixStream;

    let names = |dir: &std::path::Path| {
        let entries = fs::read_dir(dir).expect("a directory");
        let mut names: Vec<_> = entries.map(|e| e.expect("an entry").file_name()).collect();
        names.sort();
        names
    };
    let (expected, _) = init_in(&[], "", &[]);
    for args in [&[][..], &["--json"]] {
        let dir = tempfile::tempdir().expect("temp dir");
        let (reader, writer) = UnixStream::pair().expect("a pair");
        drop(reader);
        let out = Command::new(env!("CARGO_BIN_EXE_cargo-baseline"))
            .args(["baseline", "init"])
            .arg(dir.path())
            .args(args)
            .stdout(OwnedFd::from(writer))
            .stderr(std::process::Stdio::piped())
            .spawn()
            .and_then(std::process::Child::wait_with_output)
            .expect("binary runs");
        assert!(out.status.success(), "{out:?}");
        assert_eq!(names(dir.path()), names(expected.path()));
    }
}
