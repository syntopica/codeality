# Changelog

## Unreleased

- Add `cargo baseline affected`: runs `cargo test` only for the packages the
  changed files reach (committed since `--base`, staged, unstaged, untracked)
  plus their reverse dependents, widens to the whole workspace on `Cargo.lock`,
  the root `Cargo.toml`, `build.rs`, `.cargo/config*`, `rust-toolchain*`, env
  files or configured globs, and always closes by saying the full gate has not
  run. Git runs without `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE`, so it
  works inside a hook in a linked worktree.
- Add `cargo baseline audit` with the advisory `test-binaries` and
  `dev-debug-info` observations (new `observation` severity, never fails).
- New `baseline.toml` keys: `test_binaries_max`, `affected_widen`,
  `affected_map`.
