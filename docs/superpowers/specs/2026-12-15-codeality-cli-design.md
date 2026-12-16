# `codeality` CLI: `doctor` and `install`

Status: draft for owner approval - 2026-12-15

## Intent

After every baseline release the owner rolls the new versions across the
repositories under `~/p` by hand, and many of them end up half-applied: a
package missing, the CI not running the gate, hooks that never fire, a release's
"Action required" step skipped. A `baseline-estate ~/p` run on 2026-12-15 showed
6 of 36 npm consumers, 5 of 13 Python projects and 0 of 4 Dart projects fully
wired, and that count only includes repositories that already depend on some
`@syntopica/` package.

The checks that exist are spread over eight entry points (`create-baseline`,
`baseline-estate`, `baseline-changes`, `codeality-py`, `cargo baseline`,
`codeality-go`, `codeality-dart`, `codeality-swift`), so nobody runs them as a
routine. The goal is one CLI, `codeality`, with the same shape as `tadu`: a
`doctor` that says precisely what is wrong in one repository or in the whole
workspace, and an `install` that adopts the baseline or brings a repository up
to date, libraries included. The owner asked for it to be as complete as
possible: library detection, installation and updates, the rules that should be
on, hooks, CI, and the rest.

## Goals

- `codeality doctor [path]` checks one repository;
  `codeality doctor --workspace [root]` checks every repository under a root
  (default `~/p`) and prints the estate table. Read-only, always.
- `codeality install [path...]` plans the changes that make `doctor` pass where
  they can be made mechanically, and applies them with `--write`. It installs
  missing baseline libraries, updates outdated ones, scaffolds missing config,
  hooks, scripts and CI, and applies the migrations shipped for crossed
  releases. It then runs `doctor` again and reports what is left.
- Cover every ecosystem the baseline supports: npm (pnpm/npm/yarn/bun), Python
  (`codeality-py`), Dart/Flutter (`codeality_dart`, `codeality_lints`), Go
  (`codeality-go`), Rust (`cargo-baseline`), Swift (`codeality-swift`).
- Every finding names the repository, project, check, file and line, what was
  expected, what was found and the next step.
- "Action required" release steps become checks that keep failing until the
  repository satisfies them, instead of a note printed once.

## Non-goals

- Running the gates themselves (lint, tests, type-check). `doctor` checks that
  each gate is configured and reachable; whether it passes is the gate's job.
- Committing, pushing or opening pull requests in consumer repositories.
- Managing system SDKs (Node, Python, Flutter, Go, Rust, Xcode). A missing SDK
  is reported, never installed.
- Agent instruction files (`CLAUDE.md`, `AGENTS.md`) beyond reporting stale
  commands they name. Their content is owned by `agent-guidance-maintenance`.

## Anti-goals (failure even if it technically works)

- `doctor` executing project code: importing a JS config, sourcing a script,
  running a hook, installing a package or writing a stamp. A workspace scan over
  50 repositories must leave every byte as it was.
- `install` overwriting the project's own choices: a tuned knip config, a custom
  hook dispatcher, a justified rule exception, a Git-sourced pin, a stricter
  threshold. Unclear ownership becomes a conflict with a proposed diff, never a
  silent write.
- A healthier-looking estate number produced by excluding repositories that
  adopted nothing, or by checks that match a word instead of a command (today
  `\baudit\b` counts `test:audit` as a dependency audit).
- Lowering a version, a threshold or a lint severity to make a check pass.

## Constraints

- Repository rule: one exported unit and one responsibility per file, explicit
  imports, no grab-bag modules. Applies to every new file.
- Publishing through npm Trusted Publishing (`publish.yml`, OIDC). The new
  package must be added to the workflow's `package` options and registered as a
  trusted publisher on npmjs.com before its first release (owner action).
- Node 20+ is the only prerequisite of the unified CLI. Native tools
  (`codeality-py`, `cargo baseline`, ...) stay usable on their own.
- Release notes convention: `### Action required` sections in each package's
  `CHANGELOG.md` (see repository `CLAUDE.md`).
- `create-baseline` and `baseline-estate` are referenced by scaffolded scripts,
  docs and the root `conformance`/`estate` scripts; they must keep working.

## Approaches considered

1. **New package `@syntopica/codeality`, bin `codeality`. Chosen by the owner.**
   The engine
   (`create-baseline/bin/{conformance,scaffold,estate,python,dart,go,swift}`)
   and the version catalogs move into it. `create-baseline` becomes a thin
   package that depends on it and maps its old flags onto the new commands. It
   costs a move of about 80 files and two coordinated releases. In return the
   command is the name the owner asked for, and there is one engine.
2. **A `codeality` bin added to `create-baseline`** (Codex's proposal). This is
   the smallest change, a minor bump. Its invocation would be
   `pnpm dlx --package @syntopica/create-baseline codeality doctor`, which
   defeats the purpose of a single obvious command.
3. **A native binary (Rust or Go).** Rejected: every existing check is in JS,
   and every machine that has the repositories has Node.

## Design

### Package and compatibility

- New workspace package `packages/codeality`, published as
  `@syntopica/codeality`, bin `codeality`. Usage:
  `pnpm dlx @syntopica/codeality doctor` or a global install.
- It owns the version catalogs (`catalog/npm.json`, `python.json`, `dart.json`,
  `go.json`, `swift.json`, plus a new `rust.json`), regenerated by
  `scripts/sync-versions.mjs`. The npm catalog adds `@syntopica/test-quality`,
  `ui-quality` and `db-quality` as optional capabilities.
- `@syntopica/create-baseline` keeps its two bins as wrappers: `--soft`,
  `--check`, `--hard` map to `codeality doctor` with the matching profile;
  `--fix` and `--write` keep writing immediately, as they do today, and run
  exactly today's fix and scaffold set (the moved `applyFixes` and
  `writeMissing`), not the new installer. Parity tests pin that. Its README
  points at `codeality`. Old output format is kept for one minor release. After
  that it is deprecated in a changelog entry.
- Runtime dependencies are allowed for structured parsing, with locations: a
  YAML parser, a TOML parser and a JSONC parser. Today's text matching of
  workflows is the source of several false results. My call; the builder picks
  the libraries.

### Commands

```
codeality doctor [path] [--workspace [root]] [--json] [--offline] [--strict] [--only <ecosystem|check>]
codeality install [path...] [--write] [--json] [--offline] [--allow-dirty] [--only <ecosystem|check>]
codeality explain <check-id>
```

- `doctor` with no path resolves the enclosing Git root and checks every project
  inside it; a path inside the repository narrows project checks but keeps the
  repository-level ones (CI, hooks).
- `install` is a dry run until `--write`, like `tadu`. My call: it matches the
  workspace's habits and makes an accidental run harmless.
- `install --write` refuses a repository whose files it would touch have
  uncommitted changes, unless `--allow-dirty`. It never stages or commits.
- `install` accepts several paths and `--workspace`; each repository is planned
  and applied on its own, and one failing repository does not stop the others.
- `explain` prints a check's purpose, its evidence rules and its fix, so a
  finding's id is self-documenting.

### Workspace scope

- `--workspace` reads an optional `codeality-workspace.json` at the root
  (`~/p/codeality-workspace.json`, committed in `~/p`), modelled on
  `tadu-workspace.toml`: `ignore` lists repositories that must not adopt the
  baseline (third-party clones such as mempalace, agentmeter, pyfirma), each
  with a `reason`. Ignored repositories are listed once as ignored, never
  counted. Nothing is written into a foreign repository to opt it out.
- A Git repository with no supported manifest at all is listed as `unsupported`
  and not counted. A repository with a supported manifest and no baseline is
  counted as `not adopted`.

### Adopting a repository that has nothing

- `install` picks the profile from the repository: the framework is detected
  with the existing `detectFramework` (Tauri, Nuxt, Astro, Nest, Next, TanStack
  Start, Vue, React, TS package) and its counterparts for the other ecosystems;
  `--profile <template>` overrides it. Ambiguous detection is a conflict that
  names the candidates, never a guess.
- Unlike `create-baseline` today, install also creates an absent
  `eslint.config.ts`, Prettier config, `tsconfig.json` and the `lint`,
  `type-check`, `format`, `test` scripts, copied from the matching template
  under `templates/*` (shipped inside the package). Existing ones are never
  replaced. The owner asked for the most complete install.
- The scaffold modules move over and are reused; the template copy is the new
  part.

### Check registry

Each check is one module exporting one descriptor:

```
{ id, ecosystem, scope: 'repository'|'project', severity, applies(context),
  inspect(context) -> Finding[], plan?(context, finding) -> Operation[] }
```

`registry.mjs` exports one ordered array of explicitly imported descriptors.
Discovery, context loading, parsing, version resolution, waivers, planning,
writing and rendering are separate modules. Checks read an immutable context
snapshot built once per repository, with the date and the release catalog
injected, so tests are deterministic.

A missing prerequisite yields one root finding and marks the checks that depend
on it as blocked; independent checks still run. Today a missing package stops
`--check` before any wiring check runs and hides 11 to 14 errors per repository.

### What `doctor` checks

Existing checks move over unchanged first (parity), then the additions below.
Priority P0 is the first release.

| Area             | Checks                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Priority |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Discovery        | Every Git repository under the root, including ones that adopted nothing; the ecosystems and projects inside each (pnpm/npm/yarn workspaces, uv projects, pubspecs, Go modules and `go.work`, Cargo workspaces including `src-tauri`, SwiftPM/plain roots). The estate denominator includes unadopted supported projects.                                                                                                                              | P0       |
| Libraries        | Each required baseline package (by profile) is declared in the importer that needs it. Separately: declared range, locked resolution, installed version, latest compatible release in the registry, catalog version. Distinct findings for missing, below floor, range admits newer but lock is old, installed differs from lock, newer major available (blocked until a migration record exists). Also the peers the ESLint config actually composes. | P0       |
| Lockfile         | Lock exists, is tracked, matches the manager in `packageManager`, and agrees with the manifest's specifiers (no reinstall needed).                                                                                                                                                                                                                                                                                                                     | P0       |
| Migrations       | Every applicable `Action required` record between the version recorded in `.baseline-versions.json` and the installed version, evaluated by its predicate every run (see Migrations).                                                                                                                                                                                                                                                                  | P0       |
| Hooks            | Effective `core.hooksPath`, gitfile/worktree resolution, executable bit, which manager dispatches, and what each hook runs: staged lint and format on pre-commit, commitlint on commit-msg, secret scan and the profile's gate on pre-push. A hook that exists but runs nothing of the baseline is a finding. Repository wiring and local installation are reported separately.                                                                        | P0       |
| CI               | Parse workflows; trace automatic trigger to job to step to script to tool, including reusable workflows, `working-directory`, matrices, direct tool commands, `continue-on-error` and `                                                                                                                                                                                                                                                                |          | true`. Every required gate must be reached on push or pull request. Manual-only CI is a finding unless waived. Actions pinned by SHA. Install uses the frozen lock. | P0  |
| Gate matchers    | Gates match commands, not words: `pnpm audit` / `baseline-audit` for the dependency audit, `codeality-test check` for the suite audit; each is its own gate.                                                                                                                                                                                                                                                                                           | P0       |
| Lint rules (npm) | `eslint.config.*` composes the `@syntopica/eslint-config` presets for the detected framework and the `code-policy` plugin. Statically detected `off`/`warn` overrides of baseline rules, broad ignores, and `--max-warnings` > 0 are findings with location. A rule override with a comment stating the reason is reported as info, not error. Dynamic configs that cannot be read statically are `unknown`, never pass.                               | P0       |
| Other npm config | Prettier config import, tsconfig `extends` chain and relaxed strict flags, knip, dependency-cruiser, oxlint preset, commitlint, jscpd threshold, type coverage floor, coverage provider and thresholds, suite audit, Gitleaks, audit allowlist expiry, Renovate present with the baseline preset. Existing checks first, then each listed item.                                                                                                        | P1       |
| Python           | Tool and `quality` group declared and locked at the catalog version; Ruff select/ignore/per-file against `codeality-py`'s shipped `ruff.toml`, `ruff.toml` shadowing `pyproject`; mypy strict; deptry, pytest and coverage tables; CI running `codeality-py gate`; hooks.                                                                                                                                                                              | P1       |
| Dart             | `codeality_lints` include in `analysis_options.yaml`, strict flags, ignored diagnostics, CLI and lints versions independently, Git pins, CI job per project with correct `working-directory`, every activation pin (not only the first).                                                                                                                                                                                                               | P1       |
| Go               | `codeality-go.yaml`, managed `.golangci.yml`, CI job and pin, tool versions of `golangci-lint` and `govulncheck`.                                                                                                                                                                                                                                                                                                                                      | P1       |
| Rust             | `baseline.toml`, `clippy.toml`, `rustfmt.toml`, `deny.toml`, toolchain file, workspace lints table and member inheritance, CI flags (`-D warnings`), tool pin.                                                                                                                                                                                                                                                                                         | P1       |
| Swift            | `codeality-swift.yaml`, `.swift-format`, `.swiftlint.yml`, CI job and pin.                                                                                                                                                                                                                                                                                                                                                                             | P1       |
| Maintenance      | Renovate config coverage of baseline packages; tadu backlog excluded from formatters and lint where tadu is used; instruction files naming commands that no longer exist.                                                                                                                                                                                                                                                                              | P2       |

The checks use static evidence only. Each finding says how far it got:
`declared`, `reachable` or `installed`. `doctor` never claims a gate passes.

### Versions

- Online by default: one lookup per package per run against npm, PyPI, pub.dev,
  the Go module proxy, and Git tags for `cargo-baseline` and `codeality-swift`
  (Rust is not on crates.io). Tags come from
  `git ls-remote --tags https://github.com/syntopica/codeality`: the repository
  is public, so no token and no GitHub API rate limit. Timeouts and bounded
  retries. Results are deduplicated across the workspace run, so a 50-repository
  scan makes one lookup per tool.
- `--offline`, or a registry outage, falls back to the bundled catalog and says
  so in the output; freshness findings become `unknown`, not pass.
- The target version is the newest stable release compatible with the project's
  engines and peer set. A newer major, or a 0.x minor, without a migration
  record is shown as available but blocked. Never a prerelease, never a
  downgrade, never a Git-sourced pin replaced by a registry version without the
  owner saying so (reported instead).

### Migrations

- Each package ships `migrations.json`: records with `id`, `package`, `version`,
  `applies` (a declarative predicate over the context), `verify` (a predicate
  that is true once done), an optional `operation` install may run, and `manual`
  text when it cannot be automated.
- Release CI (`release:check`) fails when a `CHANGELOG.md` `### Action required`
  section has no matching record. Changelog prose is never executed.
- `doctor` evaluates every record from the stamped version to the installed one
  on each run; a record stays a finding until `verify` holds or a waiver names
  it. `.baseline-versions.json` stays the notice stamp that `baseline-changes`
  uses; it is not proof that work was done.
- Records are written for both existing `Action required` entries (test-quality
  0.8.0 and 0.8.1; the other changelogs only mention the convention), so
  `release:check` enforces the rule over the whole history from day one.

### `install`

Plan, then apply, then run `doctor` again:

1. Build the plan from every failing check that has `plan`. Each operation names
   its file, the expected current content hash (or absence), a typed edit and a
   postcondition. Operations on the same file are merged; conflicts are
   reported, not resolved by guessing.
2. Ownership: install may create absent files, add missing keys, scripts and
   dependencies, bump the version of a baseline-owned dependency, and change
   regions it generated itself and nobody edited since. Anything else (an
   existing script with a different value, a custom hook, a rule exception) is a
   conflict printed with a proposed diff.
3. Libraries are installed with the project's own manager (`pnpm add -D`,
   `uv add --group quality`, `dart pub add --dev`, `go install ...@vX`), which
   regenerates its lock. Lockfiles are never edited as text. Lifecycle scripts
   stay off where the manager allows it.
4. Native scaffolders (`codeality-py init`, `codeality-dart init`,
   `codeality-go init`, `codeality-swift init`, `cargo baseline init`) are the
   authority for their own files. Python, Go, Dart and Swift already have a
   plan-only mode (`--check`, exit 2 on conflict) and `--apply`, but print human
   text. Each gains `init --check --json` (one planned operation per line: path
   relative to the project, disposition, detail and the resulting content, which
   install writes itself through its journal), released before install is
   enabled for that ecosystem; `cargo baseline init`, which writes directly
   today, gains `--check` and `--json` first. Install applies only creations and
   merges; native `--force` is never used. The unified CLI does not reimplement
   their planning.
5. Hooks are installed through the repository's existing manager
   (`baseline-hooks-install` / `lefthook install`); a foreign manager or a
   custom dispatcher is left alone and reported.
6. Writes are atomic per file, re-checked against the planned hash just before
   writing, and journaled so a failure restores only what this run changed. A
   second `install --write` with the same catalog plans nothing.

### Output, waivers and exit codes

- Human output groups by repository, project and severity. `--workspace` adds
  the estate table (one row per project, one column per area) at the end.
- `--json` writes one JSON object per finding per line, deterministic order,
  nothing else on stdout; counts go to stderr. Same shape as
  `tadu doctor --json`. Fields:
  `schemaVersion, repo, project, ecosystem, id, subject, severity, status, expected, actual, evidence[{path,line}], fix`.
- `baseline.exceptions.json` keeps its format (`id`, `reason`, optional
  `expires`) and gains optional `project` and `subject` keys for narrower
  waivers. It now applies to every ecosystem. Expired, invalid and unused
  waivers are findings. Waived findings are shown, not counted.
- Finding status is one of `open`, `waived`, `blocked` (a prerequisite finding
  prevents evaluating it) and `unknown` (no trustworthy static evidence: a
  dynamic config, a registry outage, `--offline` freshness).
- Estate: a project is "fully wired" only with zero `open`, `blocked` and
  `unknown` findings; waived ones are allowed. `blocked` and `unknown` count as
  not verified, never as pass.
- Exit codes: `0` nothing `open`, `blocked` or `unknown` at error severity; `1`
  any `open` or `blocked` error (warnings too under `--strict`); `2` invalid
  invocation or unreadable configuration; `3` the run itself could not complete
  (a repository unreadable, a tool crash, a failed install). `unknown` findings
  exit `1` under `--strict` and are warnings otherwise, so an offline run is
  usable. Workspace mode returns the highest.

## Delivery order

1. Create `packages/codeality`, move the engine, keep `create-baseline` and
   `baseline-estate` as wrappers with identical output (parity tests against
   today's fixtures). Publish both.
2. `doctor` P0: discovery including unadopted repos, blocked-not-stopped
   prerequisites, libraries and registry versions, lockfile, gate matchers,
   hooks, CI tracing, npm lint rules, migrations with the first records,
   `--json`, exit codes. Run it over `~/p` next to `baseline-estate` and explain
   every difference before calling it done.
3. `install` for npm, then Python, Dart, Go, Rust, Swift, each enabled only
   after its fixtures pass.
4. `doctor` P1 and P2 checks.
5. Field test over the real estate: run `doctor --workspace ~/p` and `install`
   (dry run, then `--write` repository by repository) on the repositories and
   projects under `~/p`. Every false positive, false negative, crash or wrong
   plan is a defect in `codeality`, fixed at its source with a regression
   fixture, not worked around in the consumer.
6. Fix what the field test finds in the consumers: apply `install --write` where
   the plan is clean, resolve conflicts by hand where it is not, and commit and
   push each consumer on its own `main`. Record what cannot be fixed now in that
   repository's backlog. Re-run `doctor --workspace` until every counted project
   is fully wired or carries a dated waiver.
7. Make agents use the CLI by default instead of rolling versions by hand: the
   `codeality` repository's `CLAUDE.md`, the `~/p` workspace `CLAUDE.md`, and
   the shared agent guidance (the `dependency-upgrade` skill and any rule or
   skill that describes a manual baseline rollout, edited at their source in
   `~/p/agents` through `agent-guidance-maintenance`) point at
   `codeality doctor` and `codeality install`. The manual rollout steps they
   describe today are replaced, not kept beside the new ones. The memory files
   that record manual rollout procedures are updated to match.

## Acceptance

- `doctor` and `install` (dry run) leave every file byte-identical; checked by
  hashing fixture trees before and after.
- Each template under `templates/*`, copied out as an external consumer, passes
  `doctor` with zero findings; each fixture that mutates one dimension (missing
  package, stale lock, disabled preset, wrong `working-directory`,
  non-executable hook, skipped release, expired waiver) produces exactly the
  expected finding.
- `install --write` on each mutated fixture makes `doctor` pass, touches only
  the expected files, and a second run plans zero operations.
- Regression cases found in the 2026-12-15 survey: `test:audit` does not satisfy
  the dependency audit; inline Gitleaks/`pnpm audit` in a workflow is
  recognised; a missing npm package does not hide wiring findings; Python rules
  are inspected even at the right lock pin; a Git-pinned Dart caller is
  reported, not rewritten.
- `pnpm check:ci` green; `release:check` knows the new package.

## Left to the builder

- Choice of YAML, TOML and JSONC parsers, and of the npm registry client.
- File layout inside `packages/codeality` within the one-unit rule.
- The predicate language of `migrations.json` (a small declarative set is
  enough: file exists, key equals, script contains command, dependency at
  least).
- The exact estate table columns.
- Where parity fixtures live and how they are generated.

## Calls I made (owner to check)

- `install` is a dry run until `--write`, and refuses dirty files without
  `--allow-dirty`.
- `doctor` checks registries online by default; `--offline` uses the bundled
  catalog.
- Runtime parser dependencies are allowed in the new package.
- The old `create-baseline` output stays for one minor release, then the
  wrappers are deprecated.
- Rule overrides with a written reason are info, not errors.
- Third-party repositories are opted out in a workspace file in `~/p`, not in
  the repositories themselves.
- Install creates absent ESLint, Prettier and TypeScript setups from the
  templates, which `create-baseline` deliberately never did.
- Native init commands gain a JSON plan mode instead of the CLI reimplementing
  them; `cargo baseline init` gains a plan mode.
- `blocked` and `unknown` never count as wired; offline unknowns are warnings
  unless `--strict`.
- The `create-baseline --fix`/`--write` wrappers keep today's immediate-write
  behaviour and scope.
