# cargo-baseline: agent install runbook

Deterministic, non-interactive procedure for an AI agent (or a human in a hurry)
to install the Rust baseline into any project. Every step states the command to
run and the check that proves it worked. Human-oriented rationale lives in
[rust-baseline-adoption.md](rust-baseline-adoption.md); this file is the
executable version.

Scope: installation and gate wiring only. Fixing the violations the gate reports
is a separate refactor effort (see the adoption guide's triage order).

## Step 0: install the binary

```bash
cargo install --locked --git https://github.com/syntopica/codeality \
  --tag cargo-baseline-v<version> cargo-baseline
# Local monorepo checkout alternative:
# cargo install --path <baseline-repo>/packages/cargo-baseline --locked
```

`<version>` is the one in the install command of the
[crate README](../../packages/cargo-baseline/README.md#install). The crate is
not on crates.io, and `codeality doctor` reports an install without a tag in CI
as an error.

Verify: `cargo baseline --help` lists the `check` and `init` commands.

## Step 1: locate the Rust crate and classify the layout

Find the `Cargo.toml` that owns the source. Classify:

- **A. Single crate at repo root** (Cargo.toml + src/ at root).
- **B. Crate in a subdirectory** (e.g. Tauri: `src-tauri/Cargo.toml`).
- **C. Cargo workspace** (root Cargo.toml has `[workspace]`; may also have its
  own `[package]`).

Record the crate dir as `CRATE_DIR` (repo root for A/C, the subdir for B).

## Step 2: scaffold

```bash
cd "$CRATE_DIR"
cargo baseline init --ci --check   # the plan; writes nothing
cargo baseline init --ci
```

It prints one line per file, with paths relative to `CRATE_DIR`:

- `create`: the file was absent and is written. `baseline.toml`, `clippy.toml`,
  `rustfmt.toml`, `deny.toml`, `rust-toolchain.toml` and the workflow.
- `merge`: the lint table is appended to a `Cargo.toml` that has none.
- `unchanged`: the file exists, or already has what `init` would add. Nothing is
  overwritten. An `unchanged` on `baseline.toml` means the project was already
  initialized: compare it with the defaults of the README by hand.

Verify: a second `cargo baseline init --ci --check` prints no `merge` line, and
`create` for nothing but `workspace-lints.toml`.

## Step 3: check the CI workflow

`init --ci` writes `.github/workflows/baseline.yml` at the repository root in
every layout. For layout B it already sets the working directory, the cache
workspace and the manifest path of cargo-deny. Do not move it, and do not edit
its pinned `cargo install` line.

- `unchanged ... (already runs cargo baseline check)`: another workflow checks
  this crate or its workspace. Nothing to do. A workflow that takes the
  directory from an expression (`${{ matrix.crate }}`) counts too: make sure the
  crate is in its list.
- `create ... baseline-<directory>.yml`: `baseline.yml` checks another crate of
  the repository, so this one has its own.
- `unchanged ... (exists)` on `baseline.yml`: a workflow of that name exists and
  does not run the check. Merge by hand; do not clobber it.
- cargo-deny asks every crate for a `license` field, except one with
  `publish = false`. `cargo new` does not write that key: add it to each private
  crate, or cargo-deny stops with `error[unlicensed]`. Do not invent a license.
- The workflow runs on pushes to `main`. Change the branch when the default
  branch has another name.

Verify: `git -C <repo-root> status` shows the workflow at root level only.

## Step 4: check the lint set in Cargo.toml

`init` already added the tables: `[lints.*]` for a single crate, and for a
workspace `[workspace.lints.*]` in the root plus `[lints] workspace = true` in
each member. Do not paste them again: Cargo rejects a manifest with a duplicate
table.

Only a manifest marked `unchanged ... (has a lint table of its own)` needs work,
and only when that table was there before `init`:

- Root or single crate: merge the missing lints of `workspace-lints.toml` into
  the existing tables. `init` writes that file only when a person has to merge
  it; otherwise read it in
  [the assets of the crate](../../packages/cargo-baseline/assets/workspace-lints.toml).
  For a single crate read each `[workspace.lints.X]` header as `[lints.X]`.
- Workspace member: replace its `[lints.*]` tables with `[lints]` and
  `workspace = true`, moving what it needs to the root. The `lints-inheritance`
  rule fails the check for a member without it.

Delete `workspace-lints.toml` once it is merged.

Permitted adaptations (record each one as a comment above the table):

- `unsafe_code = "warn"` instead of `"deny"` ONLY if
  `grep -rn "unsafe " src/ --include='*.rs'` shows a required unsafe block (e.g.
  an FFI/JNI entrypoint). Name the file in the comment.
- Nothing else. Do not soften the clippy denies; do not delete lints.

Verify: `cargo check` still exits 0 (new WARNINGS are expected and fine; a build
ERROR means a deny lint hit: resolve per the rule above or stop and report).

## Step 5: first check run

```bash
cd "$CRATE_DIR" && cargo baseline check > /tmp/baseline.txt; echo "exit: $?"
```

Notes for correct interpretation:

- Capture the exit code directly, NOT through a pipe (`check | tail` returns
  tail's exit code).
- Non-zero exit with `error[...]` lines is the EXPECTED outcome on an existing
  codebase: it is the debt inventory, not a tool failure.
- Tool failure signals (stop and report a cargo-baseline bug): a panic, or
  `error[parse-error]` on a file that `cargo check` accepts.

Record the summary line (`baseline: N errors, M tips`) and the per-rule counts
(`grep -o 'error\[[a-z-]*\]' /tmp/baseline.txt | sort | uniq -c`).

## Step 6: commit

Commit exactly these paths (nothing else):

- The workflow `init --ci` created under `.github/workflows/` (repo root)
- `$CRATE_DIR/{baseline.toml,clippy.toml,rustfmt.toml,deny.toml,rust-toolchain.toml}`
- `$CRATE_DIR/.baseline-versions.json`, which the first `check` writes
- The edited Cargo.toml(s)

Message shape: `chore: adopt cargo-baseline structural gate`, body stating the
current error count and any lint adaptation made. Follow the target repo's
commit conventions.

## Step 7: report

Tell the human:

1. The summary line and per-rule counts from Step 5.
2. Any adaptation made in Step 4 (with the file that forced it).
3. That CI's baseline job stays red until the violations are refactored, and
   that clippy/fmt steps may also be red on a legacy codebase (the adoption
   guide's ratchet + triage order is the fix path; do not start that refactor as
   part of installation).
