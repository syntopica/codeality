# cargo-baseline

Structural linter and config scaffolder for Rust: atomic files, placement, size
caps, no inline SQL. Brings the same discipline as `@syntopica/eslint-config` to
Rust/Tauri crates.

- **Design spec:**
  [docs/superpowers/specs/2026-07-23-rust-baseline-design.md](https://github.com/syntopica/codeality/blob/main/docs/superpowers/specs/2026-07-23-rust-baseline-design.md).

## Install

```bash
cargo install --locked --git https://github.com/syntopica/codeality \
  --tag cargo-baseline-v0.4.0 cargo-baseline
```

## Usage

```bash
cargo baseline init [--ci] [--check] [--json]
                              # scaffold baseline.toml, clippy.toml, rustfmt.toml,
                              # deny.toml, rust-toolchain.toml and the lint table
                              # of Cargo.toml (--ci also writes the workflow;
                              # --check writes nothing)

cargo baseline check [PATH]  # run structural rules + tips over a crate or
                              # workspace (default PATH: .)
```

```bash
cargo baseline affected [PATH] [--base REF] [--plan] [-- CARGO_TEST_ARGS]
                              # run only the tests the changes reach

cargo baseline test [PATH] [--jobs N] [-- BUILD_FLAGS]
                              # the tests of `cargo test --workspace`, with
                              # several test binaries running at once

cargo baseline audit [PATH]   # inspect the configuration for test costs
cargo baseline measure [PATH] # run and time all workspace tests and doctests
```

`check` exits non-zero if any error-severity rule fires - safe as a CI or
pre-commit gate. Tips never affect the exit code.

`init` never replaces a file. It leaves a tool's configuration alone under every
name the tool reads (`.clippy.toml`, `.rustfmt.toml`, `.deny.toml`,
`.cargo/deny.toml`, `.config/deny.toml`, `rust-toolchain`), in the project and
in its parent directories up to the repository root. `workspace-lints.toml` is
written only when a lint table has to be pasted by hand. In a workspace member
it inherits the root's lint table and leaves the root's `baseline.toml` in
charge. It writes nothing when it cannot carry out the whole plan.

`check` scans the workspace members Cargo reports, so `workspace.exclude` and
member patterns mean what they mean to Cargo.

Started in a member, `check` follows the `baseline.toml` of the workspace root,
unless the member has one of its own. A run at the root applies the root file to
every member and names the files of members it does not read.

## `affected`: the inner-loop test run

`affected` tests the packages your changes reach. It reads every change since
`--base` (default `HEAD`): committed, staged, unstaged and
untracked-but-not-ignored files. It then:

- picks the package that owns each changed file and adds its reverse dependents,
  from `cargo metadata --no-deps` and `Cargo.lock`. A path dependency outside
  the workspace, the path dependencies it has itself and a crate behind
  `[patch]` lead to the members that need them. A changed submodule selects
  every package in it;
- widens to the whole workspace when a change can reach every test without a
  dependency edge: `Cargo.lock`, the root `Cargo.toml`, `build.rs`,
  `.cargo/config*`, `rust-toolchain*`, `.env*`, a deleted crate manifest, or a
  match for `affected_widen`;
- adds the packages named by `affected_map` when a changed file matches.

`PATH` can be any directory of the workspace. The plan, the globs and
`baseline.toml` are always those of the workspace root. `audit` works the same
way.

`--plan` prints what would run and runs nothing. Arguments after `--` go to
`cargo test`. The last line always says the full gate has not run, or that the
changes are untested when no package was reached. A file outside every package
(docs, CI) selects nothing, so a docs-only change reports untested.

Inside a git hook in a linked worktree, git exports `GIT_DIR`, `GIT_WORK_TREE`
and `GIT_INDEX_FILE`; `affected` removes them before it runs git, so the
repository is found from the project path and not from the hook's.

It is a feedback loop, not a gate: run `check` and the full `cargo test` in CI.
When `cargo-nextest` is on PATH, a normal run uses `cargo nextest run` and then
`cargo test --doc` for the selected members with doctests enabled. Both receive
shared build flags such as `--features`, `--release` and `--locked`. When
nextest is absent or the arguments select test targets or change harness
behavior, the command uses `cargo test`.

## `test`: the whole suite, binaries in parallel

`cargo test` runs the tests inside a binary on several threads but starts the
binaries one after another, so a workspace with many of them leaves most cores
idle. `cargo baseline test` builds the same binaries and runs half as many as
there are cores at once (`--jobs` changes it), largest first, then the
workspace's doctests. Each binary gets the directory and the environment Cargo
gives it, because Cargo itself is asked for them. A binary prints one line when
it ends and its whole output when it fails, a failure does not stop the others,
and the last line adds up passed, failed and ignored tests: compare it with
`cargo test --workspace` once when you adopt it. A project with 55 binaries and
3,883 tests went from 87 s to 41 s with the same totals.

- Build flags go after `--`. Test filters are refused: use `cargo test`.
- Tests in different binaries now run at the same time. A fixed port, file or
  database shared between two of them has to stop being shared.
- nextest runs one process per test. Prefer this command when a binary keeps an
  expensive fixture in memory for all its tests, and nextest when tests need
  isolation or retries.
- A custom `runner` for the target is not supported; the command stops and says
  so.

## `audit`: test-cost observations

Observations are advice with documented backing, printed as `observation[rule]`;
`audit` always exits 0.

| Observation        | Fires when                                                                               | Why                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `test-binaries`    | A package has more than `test_binaries_max` (default 5) `tests/*.rs` files.              | Cargo builds and links each as its own binary; the Cargo book suggests one `main.rs`.              |
| `dev-debug-info`   | The root manifest leaves `[profile.dev] debug` unset.                                    | Full debug info is the default; `line-tables-only` builds faster (Cargo profiles).                 |
| `hook-runs-suite`  | A hook runs an unfiltered workspace test command.                                        | Try `cargo baseline affected` in the hook and keep the full suite in CI.                           |
| `sqlite-memstatus` | SQLite is compiled in and `SQLITE_DEFAULT_MEMSTATUS` is not set in `.cargo/config.toml`. | Each allocation takes a global mutex; one suite of 1,243 tests went from 104 s to 11 s without it. |

The hook check reads Lefthook commands and jobs, Husky pre-commit and pre-push
scripts, and pre-commit entries that disable filename arguments. It recognizes
direct `cargo test --workspace` and `cargo nextest run --workspace` invocations.
In a single-member workspace it also recognizes an unscoped test command. It
does not execute hooks or follow calls to other scripts.

## `measure`: slow tests and doctest cost

With cargo-nextest installed, `cargo baseline measure` runs the whole workspace
and prints up to ten tests in descending duration order. It reads nextest's
libtest JSON events and measures wall time around the complete nextest command.
It then times a separate Cargo doctest run across all members with doctests
enabled. Wall times include compilation and runner startup. A failed nextest or
doctest run exits nonzero. `audit` itself runs no tests.

`--ci` writes the workflow at the repository root, with the crate's directory as
its working directory when the crate is below it. When `baseline.yml` checks
another crate, this one gets `baseline-<directory>.yml`. Nothing is written when
a workflow already checks this crate or its workspace.

## Enforcement

### Rules (error severity)

| Rule                      | Enforces                                                                                                                                                                                                                                                                              | Default |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `max-file-lines`          | Hard cap on code lines per file (blank/comment lines don't count).                                                                                                                                                                                                                    | 150     |
| `one-primary-unit`        | One public item (struct/enum/trait/fn/type alias) per file; its inherent and trait impls stay with it, private helper fns are banned. The `#[cfg]` variants of one item (one for unix, one for windows) count once.                                                                   | -       |
| `no-inline-sql`           | No SQL string literals in `.rs` files; load queries via `include_str!`.                                                                                                                                                                                                               | -       |
| `max-trait-methods`       | Cap on methods per trait - root-causes god traits that force monolithic `impl` blocks. Inline modules included.                                                                                                                                                                       | 12      |
| `barrel-only-mod`         | `mod.rs` / `lib.rs` hold only `mod` declarations and `pub use` re-exports (plus a `run()` fn carve-out in `lib.rs` for the Tauri entrypoint).                                                                                                                                         | -       |
| `tauri-command-placement` | `#[tauri::command]` fns only under `commands/` below the crate's `src`, or inside a crate without one, one command per file, thin wrapper delegating to a domain fn. Inline modules included.                                                                                         | -       |
| `sync-tauri-command`      | No `#[tauri::command]` on a sync fn: Tauri runs it on the main thread. Make it an `async fn`, or declare it `#[tauri::command(async)]`. Inline modules included.                                                                                                                      | -       |
| `file-matches-item`       | File name must be the snake_case of its primary item; grab-bag names (`utils.rs`, `helpers.rs`, `misc.rs`, `common.rs`) are banned outright. The crate root of a binary (`src/bin/migrate.rs` with `fn main`) and a library root the manifest names (`src/core.rs`) keep their names. | -       |
| `lints-inheritance`       | Every workspace member's `Cargo.toml` has `[lints]` `workspace = true`.                                                                                                                                                                                                               | -       |

A Tauri command that is genuinely in-memory opts out of `sync-tauri-command`
with a comment on the line directly above its attributes, or on a `//` line of
its own between the doc comment and the `fn`:

```rust
// baseline:allow sync-tauri-command
#[tauri::command]
pub fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}
```

`parse-error` is also emitted (error severity) when a `.rs` file fails to parse
with `syn`. A file below `tests` that no test target leads to, such as a
compile-fail case of `trybuild`, may be broken on purpose and is left out.

### Tips (advisory, non-blocking)

| Tip               | Suggests                                                                                                         | Default threshold                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `rusqlite`        | Migrate to a typed data layer (sqlx `query_file_as!` or SeaORM) instead of hand-rolled `Row` -> struct mappings. | rusqlite present in deps                     |
| `anyhow-in-lib`   | Use typed errors (`thiserror`) in library crates; keep `anyhow` at binary edges.                                 | lib crate (no `main.rs`) depending on anyhow |
| `unwrap-density`  | Consolidate errors with `thiserror` once `.unwrap()`/`.expect()` calls pile up.                                  | 10                                           |
| `oversized-crate` | Split into workspace crates (`crates/` flat layout).                                                             | 75 files or 8000 lines                       |

## `baseline.toml` reference

Written by `cargo baseline init`; all keys are optional and fall back to the
defaults above.

```toml
max_file_lines = 150
max_trait_methods = 12
crate_max_files = 75
crate_max_lines = 8000
unwrap_density = 10
disabled_rules = []
disabled_tips = []
test_binaries_max = 5
affected_widen = ["migrations/**"]
affected_map = [{ when = "sql/**", to = ["db"] }]
```

- `max_file_lines` - code-line cap enforced by `max-file-lines`.
- `max_trait_methods` - method cap enforced by `max-trait-methods`.
- `crate_max_files` - file-count threshold for the `oversized-crate` tip.
- `crate_max_lines` - line-count threshold for the `oversized-crate` tip.
- `unwrap_density` - `.unwrap()`/`.expect()` call threshold for the
  `unwrap-density` tip.
- `disabled_rules` - rule names to skip entirely. A name that is not in the
  table of rules is an error, and so is `parse-error`.
- `disabled_tips` - tip names to skip entirely. An unknown name is an error.
- `test_binaries_max` - integration-test file count above which `audit` reports
  `test-binaries`.
- `affected_widen` - globs (relative to the workspace root) that make `affected`
  run the whole workspace. Here and in `affected_map`, a glob that starts with
  `../` sees the files above the root, and no other glob does. A changed
  submodule matches when a file in it does.
- `affected_map` - `when` glob to `to` package names; a matching change also
  selects those packages. An unknown package name is an error.

## No inline SQL

`no-inline-sql` bans SQL string literals in `.rs` files, including inside
`format!`/query macros. Move each query to its own `sql/*.sql` file and load it
with `include_str!`:

```rust
// sql/get_user.sql
// SELECT id, name FROM users WHERE id = ?1

let sql = include_str!("../sql/get_user.sql");
let user = conn.query_row(sql, [id], |row| {
    Ok(User { id: row.get(0)?, name: row.get(1)? })
})?;
```

This works with rusqlite as-is and matches sqlx's `query_file!` convention.

A string is SQL when its keywords are uppercase, or when it starts like a
statement and shows a second sign of one: a clause, a placeholder, a column
type, a `snake_case` name or a closing semicolon. `concat!` is judged as the
string it makes. "Delete from favorites" is a label and stays. Doc comments are
not read.

## Test exemptions

`check` walks `<crate>/src` and `<crate>/tests`, skipping any nested crate (a
directory with its own `Cargo.toml`). A library or binary whose `path` lies
outside `src` brings its own directory. When that is the directory of the crate,
of its examples or benches, or one outside the crate, only the files its `mod`
declarations lead to are read. A target whose file cannot be read is an error. A
linked directory is not entered, and `check` names it on stderr. Examples,
benches, `build.rs` and code generated below `target` are not read.

A file is _test scope_ when it is a cargo integration test under
`<crate>/tests`, sits under a `tests` directory inside `src`
(`src/db/tests/mod.rs`), is declared by another module as
`#[cfg(test)] mod name;` (with or without `#[path = "..."]`), or carries the
`#![cfg(test)]` inner attribute. A file that production code declares as well is
production. Every rule skips test-scope files except `no-inline-sql`: a large
fixture reads and diffs better as `sql/*.sql` behind `include_str!` wherever it
lives.

An inline `#[cfg(test)] mod { ... }` block inside a production file is narrower.
It is exempt from `one-primary-unit` and `file-matches-item`, its lines do not
count against `max-file-lines`, SQL inside it is not reported, and its
`.unwrap()`/`.expect()` calls do not count toward `unwrap-density` - the
assertion's own data is not a defect.

Compound predicates count: `#[cfg(all(test, feature = "x"))]` and
`#[cfg(any(test, debug_assertions))]` are test scope, `#[cfg(not(test))]` is
not.

## Existing project?

See
[docs/guides/rust-baseline-adoption.md](https://github.com/syntopica/codeality/blob/main/docs/guides/rust-baseline-adoption.md)
for a step-by-step adoption walkthrough, or
[docs/guides/rust-baseline-agent-install.md](https://github.com/syntopica/codeality/blob/main/docs/guides/rust-baseline-agent-install.md)
for the deterministic runbook an AI agent can execute non-interactively.
