# `codeality doctor` P1 and P2 checks Implementation Plan

**Goal:** `doctor` reads each project's tool configuration, not only whether the
tool is installed and reached by CI: a gate that runs with the rules turned off
is reported, with the file and line.

**Architecture:** One check per ecosystem (`<ecosystem>:config`) plus three
repository-level ones. Each compares the project's file with the file the
baseline ships. The shipped files are copied into
`packages/codeality/catalog/references/` by a sync script with a `--check` mode
in CI, so a rule added to a native tool reaches `doctor` with no second list to
edit.

**Tech Stack:** Node 20+ ESM, vitest. New runtime dependency: `smol-toml` (the
spec allows a TOML parser). YAML and JSONC parsers are already there.

**Spec:** `docs/superpowers/specs/2026-12-15-codeality-cli-design.md`, table
"What `doctor` checks", rows P1 and P2. This is plan 3 of 5.

## Rules every check follows

- Static evidence only. Nothing is executed or imported.
- A file that cannot be parsed is `unknown` with the parser's message, never a
  pass.
- A setting weaker than the baseline with a comment saying why is `info`;
  without one it is an `error`. JSON cannot hold a comment, so a weaker JSON
  value is an `error` that only a waiver closes.
- A setting stricter than the baseline is never reported.
- Findings use the check id and a `subject` that names the setting, so a waiver
  can cover one setting.
- Files at the repository root (hooks, commitlint, Renovate) are asked of the
  repository, never of a nested project.

## Already covered before this plan

Coverage thresholds, suite audit, gitleaks (as a gate and a hook), tsconfig
`extends`, action pins, the tool pin of every ecosystem, and the `quality` group
of Python. They keep their ids.

## Tasks

- [x] **1. References.** `scripts/sync-config-references.mjs` copies
      `ruff.toml`, `.golangci.yml`, `clippy.toml`, `workspace-lints.toml`,
      `.swiftlint.yml`, `jscpd.json` and the TypeScript `base.json`. `check:ci`
      fails when a copy is stale.
- [x] **2. `npm:config`.** Prettier, knip, dependency-cruiser and commitlint
      configs exist and compose the baseline's; oxlint keeps `correctness` at
      `deny`; a project jscpd config or flag is not looser than the shared one;
      `--at-least` below 99 is `info`; the coverage provider is declared; every
      advisory waiver has a reason and a date that has not passed. `install`
      creates the files that are missing.
- [x] **3. `tsconfig:strictness`.** A strict flag of the base preset turned off
      in the root tsconfig or a referenced project.
- [x] **4. `python:config`.** The Ruff configuration Ruff really loads selects
      every baseline rule; extra global ignores carry a reason; `ruff.toml` does
      not shadow `[tool.ruff]`; mypy is strict; deptry, pytest and coverage are
      configured.
- [x] **5. `dart:config`.** `analysis_options.yaml` includes `codeality_lints`;
      strict modes stay on; ignored diagnostics carry a reason. Every
      `dart pub global activate` of the workflow is read, not only the first.
- [x] **6. `go:config`.** `.golangci.yml` enables every baseline linter.
- [x] **7. `rust:config`.** The baseline files exist; clippy thresholds are not
      raised; the lints table holds every baseline level; workspace members
      inherit it.
- [x] **8. `swift:config`.** `.swift-format` and `.swiftlint.yml` exist; rules
      disabled beyond the shipped list carry a reason.
- [x] **9. Repository checks (P2).** `renovate` (present, with a release-age
      cooldown, not ignoring baseline packages), `backlog:formatters` (a tadu
      backlog is excluded from Prettier), `instructions:commands` (`CLAUDE.md`
      and `AGENTS.md` name package scripts that exist).
- [ ] **10. Field calibration.** Run `doctor --workspace ~/p` before and after.
      Every new finding is read against the file it names; a false positive is
      fixed with a regression test. Then release 0.3.0.

## Decisions taken here

- A nested project owes no lefthook, commitlint or Renovate file. Shipped with
  the adoption change of 2026-12-16.
- Ruff per-file ignores and golangci-lint exclusion rules are not judged: they
  are scoped decisions, and the native gates already demand a reason where the
  tool supports one.
- The versions of `golangci-lint` and `govulncheck` are not checked: the
  `codeality-go` gate pins and runs them itself.
- CI flags for Rust (`-D warnings`) are not checked separately:
  `cargo baseline check` in CI is what `tool:freshness` already requires.
