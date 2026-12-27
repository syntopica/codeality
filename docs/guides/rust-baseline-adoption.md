# Rust baseline adoption

Step-by-step for adopting `cargo-baseline` in an existing Rust or Tauri project
(e.g. a Tauri app with the Rust side under `src-tauri/`). See
[packages/cargo-baseline/README.md](../../packages/cargo-baseline/README.md) for
the full rule/tip reference and
[docs/superpowers/specs/2026-07-23-rust-baseline-design.md](../superpowers/specs/2026-07-23-rust-baseline-design.md)
for the design rationale. For a non-interactive, command-by-command version that
an AI agent can execute, see
[rust-baseline-agent-install.md](rust-baseline-agent-install.md).

## 1. Scaffold

Install the command from its release tag. The crate is not on crates.io, and the
tag to use is the one in the
[crate README](../../packages/cargo-baseline/README.md#install):

```bash
cargo install --locked --git https://github.com/syntopica/codeality \
  --tag cargo-baseline-v<version> cargo-baseline
```

Run `init` in the crate directory, or at the root of a workspace (for a Tauri
app, that's `src-tauri/`). `--check` prints the plan and writes nothing:

```bash
cd src-tauri
cargo baseline init --ci --check
cargo baseline init --ci
```

This does everything the baseline needs in the repository:

- writes `baseline.toml`, `clippy.toml`, `rustfmt.toml`, `deny.toml` and
  `rust-toolchain.toml`. A file that exists is left as it is;
- adds the lint tables to `Cargo.toml` (see the next section);
- with `--ci`, writes `.github/workflows/baseline.yml` at the root of the
  repository, where GitHub reads it. For a crate in a subdirectory the workflow
  already carries the working directory, the cache path and the manifest path,
  and it installs `cargo-baseline` from the tag of the version that wrote it.
  Nothing is written when a workflow there already runs `cargo baseline check`
  on this crate or its workspace. When `baseline.yml` checks another crate of
  the repository, this one gets `baseline-<directory>.yml`.

Keep the `--tag` in the workflow: `codeality doctor` reports an install without
one as an error.

## 2. Lints

`init` appends the lint tables, so there is nothing to paste:

- Single crate: `[lints.rust]`, `[lints.rustdoc]` and `[lints.clippy]`.
- Workspace: `[workspace.lints.*]` in the root manifest, and `[lints]` with
  `workspace = true` in every member that has no `[lints]` of its own.

A manifest that already has a lint table is left alone. Merge the baseline's
lints into it by hand, from
[workspace-lints.toml](../../packages/cargo-baseline/assets/workspace-lints.toml);
`init` writes a copy of that file when the table lacks some of the lints, or
when the manifest writes `workspace` as an inline table and cannot take one. Do
not paste a table that is already there: Cargo rejects a manifest with a
duplicate table.

Start `init` at the root of a workspace. In a member it adds `workspace = true`
when the root has a lint table and leaves the root's `baseline.toml` in charge;
without a table at the root it gives the member one of its own and says so.

A member that keeps its own `[lints]` does not get the workspace's. That is what
the `lints-inheritance` rule reports.

## 3. First check run - triage order

```bash
cargo baseline check
```

On a real codebase this produces a lot of errors at once. Fix them in this
order, cheapest and highest-leverage first:

1. **`barrel-only-mod` / `file-matches-item` grab-bag violations first.** These
   are cheap, mechanical splits: pull logic out of `mod.rs`/`lib.rs`, rename
   `utils.rs`/`helpers.rs`/`misc.rs`/`common.rs` into files named after their
   actual unit. No design decisions required.
2. **`no-inline-sql` next.** Move each SQL string into its own `sql/*.sql` file
   and load it with `include_str!` (see the crate README's SQL pattern).
   Independent of the trait/file-size work below.
3. **`max-trait-methods` (god-trait split).** A store trait with 15+ methods
   forces a single giant `impl` block, which is usually what's blowing past
   `max-file-lines` on the store file. Split the trait into focused traits
   (interface segregation) - this alone often unlocks the file-size fix below
   without any further restructuring.
4. **Remaining `max-file-lines` / `one-primary-unit` splits.** Once the trait is
   segregated, split the `impl` blocks and any remaining multi-unit files one
   primary item per file.

## 4. Ratchet strategy

Don't try to hit the default caps in one PR on a large existing codebase.
Instead:

1. Temporarily raise `max_file_lines` in `baseline.toml` to your current worst
   offender's line count (so `cargo baseline check` passes today).
2. Lower it a bit on every subsequent PR that touches the affected files.
3. Never add rule names to `disabled_rules` as a way out - the ratchet only
   works if the rule stays on and the number keeps moving down.

## 5. Clippy adoption

Bring clippy in gradually rather than blocking CI on day one:

1. The `baseline.yml` workflow from `init` runs this command. On a codebase that
   is not clean yet, drop everything from the `--` on for now.

   ```bash
   cargo clippy --workspace --all-targets -- -D warnings --force-warn unused_crate_dependencies
   ```

2. Run `cargo clippy --workspace --all-targets` locally and fix what's cheap.
   The lints set to `deny` fail even without the flag.
3. Once the workspace is clean, put the flags back so it stays clean.

Since Rust 1.100, Cargo reports a dependency that no target uses, as the warning
`cargo::unused_dependencies`, and rustc no longer prints its own
`unused_crate_dependencies`. Remove what Cargo names. It does not check
`[dev-dependencies]`. To make it fail the build, set
`unused_dependencies = "deny"` under `[lints.cargo]`.

`--force-warn unused_crate_dependencies` is for a project pinned to an older
Rust. There the lint looks at one target at a time, so a dependency only the
library uses is "unused" in every file under `tests/`, and only one reported for
all targets can go. Do not delete the lint and do not allow it. A workflow
written by an older `init` lacks the flag, and `init` never changes an existing
file: add it there by hand.

## 6. Tauri commands must be async

`#[tauri::command]` on a non-async `fn` is an error. Tauri runs a sync command
on the main thread, so any disk, DB or network work inside it freezes the whole
UI - a 397ms SQL aggregation and an 85ms versions query each froze an app on
every click, and a sleeping external drive blocks even a `stat` for seconds.

Make the command `async` and push the blocking work into `spawn_blocking`:

```rust
#[tauri::command]
pub async fn list_versions(state: State<'_, Db>) -> Result<Vec<Version>, Error> {
    let db = state.clone();
    tokio::task::spawn_blocking(move || db.versions()).await?
}
```

`#[tauri::command(async)]` on a plain `fn` passes too: Tauri then runs it on its
async runtime instead of the main thread.

A command that is genuinely in-memory opts out on the line above it, with a
comment saying why:

```rust
// Pure string formatting with no IO.
// baseline:allow sync-tauri-command
#[tauri::command]
pub fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}
```

With a doc comment the marker may also go below it, on a `//` line of its own
before the `fn`. The marker covers only the command directly below it. To turn
the rule off for a whole crate, add `sync-tauri-command` to `disabled_rules` in
`baseline.toml`.

## 7. Test scope

`cargo baseline check` walks `<crate>/src` and `<crate>/tests`, skipping any
nested crate it finds on the way (a directory with its own `Cargo.toml`, such as
a fixture project). Four forms count as whole-file test scope:

- a cargo integration test under `<crate>/tests`;
- a `tests` directory under `src` (`src/db/tests/mod.rs`);
- a file another module declares as `#[cfg(test)] mod name;`;
- a file carrying the `#![cfg(test)]` inner attribute.

The structural rules skip all four. `no-inline-sql` does not: a fixture query is
still a query, and a large one reads and diffs better as `sql/*.sql` behind
`include_str!`. If a crate genuinely wants inline SQL in its tests, disable the
rule crate-wide in `baseline.toml` rather than reshaping the fixtures.

An inline `#[cfg(test)] mod tests { ... }` block inside a production file is the
narrow case and stays fully exempt: its lines do not count against
`max-file-lines`, its `.unwrap()`/`.expect()` calls do not count toward
`unwrap-density`, and SQL inside it is not reported.

A file reached only through `#[cfg(test)] mod name;` needs nothing added to it.
The declaring `mod` is read too, so the file is recognised as test scope from
the declaration alone, and test scope is inherited: a plain `mod deeper;` inside
such a file is test scope as well.

This used to require an `#![cfg(test)]` inner attribute in each such file,
because only that file was read. Measured in a real crate, the omission counted
23 test `.unwrap()` calls as production and pinned the crate's whole total on
the test file. The attribute is still honoured and still valid Rust - there is
just no longer any reason to add one for this tool's sake.

## 8. Cross-file duplication (jscpd)

`cargo-baseline` doesn't gate cross-file duplication itself, but the same jscpd
gate the rest of the baseline uses is installable without Node:

```bash
cargo install jscpd
```

Run it from the crate root against the baseline's own config rather than writing
a separate one:

```bash
jscpd . --config node_modules/@syntopica/quality-config/jscpd.json
```

A crate with no Node install can copy that file once; it is the same config
`baseline-dupes` passes for every template.

`cargo-dupes` (AST-normalized clone detection, cargo subcommand) and
`similarity-rs` (AST-based semantic similarity) are optional audit tools worth
running by hand for deeper matching. Both are noisier than jscpd's token-based
matching and are not wired in as CI gates.
