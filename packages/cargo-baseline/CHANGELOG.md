# Changelog

All notable changes to `cargo-baseline` are documented here. A release that
needs the person upgrading to do something says so under `### Action required`.

## Unreleased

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
