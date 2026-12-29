# Changelog

All notable changes to `cargo-baseline` are documented here. A release that
needs the person upgrading to do something says so under `### Action required`.

## Unreleased

### Action required

- `check` scans exactly the members Cargo reports. Members matched by a pattern
  such as `crates/app-*` and path dependencies were not read before, and
  `lints-inheritance` now covers the root package as well, so new errors may
  appear. Crates in `workspace.exclude` are no longer checked.
- `check` reads source modules in a directory named `target`, and a file that
  production code declares as well as a `#[cfg(test)]` module counts as
  production. Fix what it reports there.
- `affected` reads `baseline.toml` at the workspace root only. Move
  `affected_widen` and `affected_map` there from a member's file.
- `max-file-lines` counts lines from the tokens of the file. A line starting
  with `/*` inside a string no longer hides the rest of the file, and a code
  line that starts with a closed comment now counts. A file that was over the
  cap this way is reported: split it, or raise `max_file_lines` for now.
- `no-inline-sql` misses fewer statements: `INSERT OR IGNORE INTO`,
  `INSERT OR REPLACE INTO`, `INSERT IGNORE INTO`, `REPLACE INTO`,
  `CREATE UNIQUE INDEX`, `CREATE TEMP TABLE`, `CREATE OR REPLACE VIEW`,
  `CREATE MATERIALIZED VIEW`, `UPDATE users AS u SET`, `UPDATE ONLY`,
  `TRUNCATE TABLE`, and an uppercase query cut off where a table name is
  appended. Move what it now reports to `sql/*.sql`.
- The clippy step `init --ci` writes stays green when a dependency is not used
  by every target. The baseline's `unused_crate_dependencies` looks at one
  target at a time, so `-D warnings` failed any crate with a dependency that a
  file under `tests/`, or the binary beside a library, does not use. `init`
  never changes an existing workflow: add
  `--force-warn unused_crate_dependencies` after `-D warnings` in yours. The
  finding is still printed. Since Rust 1.100 Cargo prints it instead, as
  `cargo::unused_dependencies`, and only for a dependency that no target uses.
- `sync-tauri-command`, `tauri-command-placement` and `max-trait-methods` read
  the items of inline modules (`mod commands { .. }`) too, except those of a
  `#[cfg(test)]` module. A command in an inline `mod commands` still belongs in
  a file under `commands/`.
- `tauri-command-placement` looks for `commands/` below the `src` of the crate.
  A crate that lives in a directory of that name passed or failed depending on
  where `check` was started. Move what is now reported to `src/commands/`.
- `no-inline-sql` reads `concat!`, as the one string it makes, so a statement
  cut between two literals is reported once. Move it to `sql/*.sql`.
- `check` reads a library or binary whose `path` lies outside `src`, such as
  `lib/lib.rs` or a `main.rs` beside the manifest. Before, such a crate passed
  without one file being read, so new errors may appear. A target whose file
  cannot be read, and a crate Cargo cannot describe, now fail the check.
- `check` started in a workspace member without a `baseline.toml` uses the one
  of the workspace root and applies `lints-inheritance` to that member. Before,
  it used the defaults. Delete the `.baseline-versions.json` such a run left in
  the member.
- `check` judges test scope inside the crate: a crate below a directory called
  `tests` is production code like any other.
- An entry of `disabled_rules` or `disabled_tips` that names no rule or tip is
  an error. It switched nothing off; correct or remove it. `parse-error` cannot
  be disabled.
- An invalid glob in `affected_widen` or `affected_map` fails every command that
  reads `baseline.toml`, not only `affected` once a file changed.
- `tauri-command-placement` looks for `commands/` inside the crate also when the
  crate has no `src`. A crate in a directory called `commands` passed with its
  commands anywhere; move those it now reports.

### Changes

- `one-primary-unit` treats the crate root of any binary (`src/bin/migrate.rs`)
  like `main.rs`: its argument struct may stay beside `fn main`.
- A `#[cfg(test)] mod name;` in the crate root of a binary (`src/bin/x.rs`)
  makes `src/bin/name.rs` test scope. It was looked for in `src/bin/x/`.
- `audit` reports the same observations from every directory of the workspace.
- `init` repairs a workspace whose members inherit a lint table the root does
  not have, which older versions could leave behind.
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
- `init` no longer breaks a workspace whose root lists itself as a member. It
  asks Cargo for the members, so those matched by a pattern such as
  `crates/app-*` and path dependencies get `[lints] workspace = true` too. A
  workspace Cargo cannot read is an error, and nothing is written.
- `init` leaves a configuration alone under every name its tool reads
  (`.deny.toml`, `.cargo/deny.toml`, `.config/deny.toml`, `.clippy.toml`,
  `.rustfmt.toml`, `rust-toolchain`) and in the parent directories up to the
  repository root. Before, the file it created hid that one.
- `init` writes `workspace-lints.toml` only when there is no `Cargo.toml` or its
  lint table lacks some of the entries, and no longer on a second run.
- `test` works when Cargo colours or silences its output
  (`CARGO_TERM_COLOR=always`, `term.quiet`).
- A test file declared as `#[cfg(test)] #[path = "x_tests.rs"] mod tests;`,
  inside an inline test module or with a raw identifier is test scope.
- `affected` gives the same plan from every directory of the workspace. From a
  member, a changed `Cargo.lock` reached no package and no test ran.
- `disabled_rules = ["lints-inheritance"]` now takes effect.
- `no-inline-sql` no longer reports English such as "Delete from favorites",
  "Select photo from gallery" or "create index: %w". A statement without
  uppercase keywords needs a second sign of SQL: a clause, a placeholder, a
  column type, a `snake_case` name or a closing semicolon.
- `no-inline-sql` skips doc comments, including those inside a macro call.
- `check` leaves a `.baseline-versions.json` that it cannot parse, for example
  one with git conflict markers, as it is and prints a warning that names it.
  Before, it replaced the file and dropped the entries of the other tools.
- The `deny.toml` `init` writes accepts a crate with `publish = false` and no
  `license`. cargo-deny stopped with `error[unlicensed]`. An existing file is
  not changed: add `private = { ignore = true }` under `[licenses]`.
- `init --ci` gives every crate of a repository a job. After the first crate the
  next ones were told that a workflow "already runs cargo baseline check",
  although it checks another directory. They now get `baseline-<directory>.yml`.
  A workflow counts only when it runs the check on this crate, on the workspace
  it is a member of, or on a directory taken from an expression such as a
  matrix; a comment does not count. Run `cargo baseline init --ci --check` in
  each crate of a repository with several.
- `init --ci` writes the directory as a quoted string, so a name such as `@app`
  no longer makes the workflow invalid YAML.
- `init` started in a workspace member adds `[lints] workspace = true` when the
  root has a lint table, and creates no `baseline.toml` beside the one of the
  root. Before, it copied the whole table into the member, and `check` then
  reported that file under `lints-inheritance`. When the root has no table, the
  member gets one and `init` says that it belongs at the root.
- `init` writes nothing when it cannot carry out the whole plan: a `Cargo.toml`
  it cannot read, a target outside the repository, a file in the place of a
  directory, a read-only file. Some of the files were written before the error,
  and an unreadable `Cargo.toml` was not mentioned at all.
- `init` leaves a manifest with an inline `workspace = { .. }` as it is and
  writes `workspace-lints.toml` to merge by hand. The table it added made Cargo
  reject the manifest.
- `init` keeps the CRLF line endings of a `Cargo.toml`.
- `test` ends when the test binaries end. A test that leaves a helper process
  running, such as a server, held it up until that process ended too.
- `baseline:allow sync-tauri-command` is accepted below the doc comment of the
  command, on a `//` line of its own before the `fn`.
- `no-inline-sql` no longer reads the path of an `include_str!` that is an
  argument of another macro.
- `check` at the workspace root names on stderr each `baseline.toml` of a member
  that it does not read.
- `check` names on stderr the linked source directories it does not enter.
- `check` no longer reports a `parse-error` for a file below `tests` that no
  target compiles, such as a compile-fail case of `trybuild`.
- `affected` traces path dependencies outside the workspace and the path
  dependencies those have, crates behind `[patch]`, also when a registry crate
  stands in between, and crates in a changed submodule. Changes to them left out
  the tests they break.
- A glob of `affected_widen` or `affected_map` that starts with `../` matches
  files above the workspace root, for example `../proto/**`.
- `affected --base develop` no longer reads `develop` as a path when a directory
  has that name. It found no change, or refused the word as ambiguous.
- `check`, `audit` and `affected` end quietly when the reader closes the pipe
  (`| head -1`) and keep their exit code. They panicked with exit code 101.
- `file-matches-item` lets a library root the manifest names, such as
  `[lib] path = "src/core.rs"`, keep its name.
- A glob of `affected_widen` or `affected_map` matches a changed submodule when
  a file in it matches: `proto/**` was ignored when `proto` is a submodule.
- `init` writes every planned file when the reader closes the pipe
  (`| head -1`). It panicked halfway and left part of the configuration.

### Fixed

- Inline SQL detection treats quoted `[...]` and `{...}` names, and the
  arguments inside a query, like the other codeality tools: none spans a second
  opening bracket.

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
