# Changelog

All notable changes to `cargo-baseline` are documented here. A release that
needs the person upgrading to do something says so under `### Action required`.

## Unreleased

- `file-matches-item` accepts the crate root of a binary under its own name
  (`src/bin/migrate.rs` with `fn main`). Cargo names the binary after the file.
- `one-primary-unit` counts the `#[cfg]` variants of one item as one unit, for
  example one `open_path` for unix and one for windows.
- `one-primary-unit` no longer reports an unnamed macro invocation
  (`thread_local! { .. }`) as an extra unit with an empty name.
- `sync-tauri-command` accepts `#[tauri::command(async)]` on a plain `fn`: Tauri
  runs it off the main thread.
- `file-matches-item` expects `match.rs`, not `r#match.rs`, for `fn r#match`.
- The `unwrap-density` tip no longer counts calls in block comments, trailing
  comments and strings.

## 0.4.0

- `cargo baseline test` runs the tests of `cargo test --workspace` with several
  test binaries at once and prints the added-up totals.
- `audit` reports a compiled-in SQLite that keeps its memory statistics on
  (`sqlite-memstatus`): every allocation then takes a global mutex, and parallel
  tests queue for it.

## 0.3.0

- `init --check` prints what init would do and writes nothing; `--json` prints
  it as one JSON object per file.
- `init` adds the lint table to a `Cargo.toml` that has none, and
  `[lints] workspace = true` to the members, instead of leaving
  `workspace-lints.toml` to be pasted. A manifest that already has a lint table
  is left alone.
- `init --ci` writes the workflow at the repository root, with the crate's
  directory, and installs cargo-baseline from its release tag. The old workflow
  installed it from crates.io, where it is not published, and failed.
- `affected` runs nextest when installed and includes the selected packages'
  doctests. Explicit Cargo test arguments retain their existing behavior.
- `audit` reports full-workspace Cargo test commands in Git hook configuration.
- `measure` reports the ten slowest nextest cases and separate doctest wall
  time.

## 0.2.0

### Added

- `cargo baseline affected`: runs `cargo test` only for the packages the changed
  files reach (committed since `--base`, staged, unstaged, untracked) plus their
  reverse dependents, widens to the whole workspace on `Cargo.lock`, the root
  `Cargo.toml`, `build.rs`, `.cargo/config*`, `rust-toolchain*`, env files or
  configured globs, and always closes by saying the full gate has not run. Git
  runs without `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE`, so it works
  inside a hook in a linked worktree.
- `cargo baseline audit` with the advisory `test-binaries` and `dev-debug-info`
  observations (new `observation` severity, never fails).
- New `baseline.toml` keys: `test_binaries_max`, `affected_widen`,
  `affected_map`.
- `cargo baseline check` compares the running version with the one recorded in
  `.baseline-versions.json` and, after an upgrade, prints the changelog sections
  in between to stderr, every `### Action required` subsection first, once. The
  changelog is embedded in the binary. Commit the file. Under `CI` it prints
  without recording.
