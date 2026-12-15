# `codeality install` (npm) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `codeality install` for npm projects: a dry-run plan built from
`doctor`'s findings, applied with `--write` through journaled atomic writes and
the project's own package manager, then verified by running `doctor` again.

**Architecture:** `install` is a layer over `doctor`. Each open finding is
turned into typed operations by its check's `plan(ctx, finding)`, or by an
adapter for the legacy `fix` objects. A pure planner merges operations per file
and reports conflicts; a writer applies them with a hash recheck and a journal;
package and lock changes are commands run by the project's manager, never text
edits of a lockfile.

**Tech Stack:** Node 20+ ESM `.mjs` (no build step), vitest, `node:crypto`
(sha256), `node:child_process` `execFile` (no shell). No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-15-codeality-cli-design.md` (sections
"Commands", "Adopting a repository that has nothing", "`install`", "Output,
waivers and exit codes", "Acceptance").

This is plan 2 of 5. Plan 1 (`doctor` P0) is built. Plan 3: `doctor` P1/P2
checks. Plan 4: `install` for Python, Dart, Go, Rust and Swift, which needs each
native tool's `init --check --json` first and the P1 checks of plan 3. Plan 5:
field test, consumer fixes, agent guidance (spec delivery steps 5-7).

## Global Constraints

- One exported unit and one responsibility per file; explicit imports; no
  grab-bag modules. New code lives under `packages/codeality/src/install/` and
  `packages/codeality/src/cli/`; tests under `packages/codeality/tests/install/`
  and `tests/cli/`.
- `install` without `--write` writes nothing and runs no command. `doctor` stays
  read-only; nothing in this plan changes its output.
- `install --write` never stages, commits, pushes, or edits a lockfile as text.
  It refuses a repository where a file it would touch has uncommitted changes,
  unless `--allow-dirty`.
- Ownership: install may create an absent file, add an absent key, script or
  dependency, and raise the range of a dependency named in `catalog/npm.json` or
  `catalog/npm-optional.json`. Anything else is a conflict printed with the
  proposed value. It never lowers a version, a threshold or a lint severity, and
  never replaces a Git-sourced or `workspace:` specifier.
- Commands run with lifecycle scripts off where the manager has the flag
  (`--ignore-scripts` for pnpm, npm and bun).
- Operation paths are repository-relative with `/` separators. Operation order
  and `--json` output are deterministic: sorted by project, then path, then
  check id, then subject.
- Exit codes: `0` nothing left to do; `1` operations planned (dry run),
  conflicts, or findings still open after `--write`; `2` invalid invocation or
  unreadable configuration; `3` a repository could not be planned or applied (a
  dirty refusal, a failed command, a changed file). Several repositories return
  the highest.
- Only npm projects get operations. A finding of another ecosystem is listed as
  manual with its existing fix text.
- Package: `@syntopica/codeality` `0.2.0`, published through `publish.yml`.

## Review Focus

- A `package.json` indented with tabs or four spaces, or with CRLF line endings:
  an added key must keep the file's indentation and line endings, and every
  other byte. Pinned in Task 1.
- A file edited between planning and writing (an editor save, a formatter): the
  write is refused for the whole repository and files already written in this
  run are restored. Pinned in Task 3.
- The package manager fails after `package.json` was edited (network down, a
  release-age policy): manifest and lockfile return to their bytes from before
  the run. Pinned in Task 3.
- A previous run was killed between two writes: the next `install --write`
  restores from the journal first and says so. Pinned in Task 3.
- A project with no detectable package manager, or with lockfiles of two: no
  command is guessed; the finding stays manual. Pinned in Task 5.

---

### Task 1: Typed edits and content hashes

**Files:**

- Create: `packages/codeality/src/install/contentHash.mjs`,
  `packages/codeality/src/install/applyEdit.mjs`,
  `packages/codeality/src/install/setJsonKey.mjs`
- Test: `packages/codeality/tests/install/applyEdit.test.mjs`,
  `packages/codeality/tests/install/setJsonKey.test.mjs`

**Interfaces:**

- Produces: `contentHash(text: string | null): string | null` (sha256 hex,
  `null` for an absent file).
- Produces:
  `setJsonKey(text: string, pointer: string[], value: unknown): string`. Parses,
  sets the key (creating parent objects), and serializes with the indentation
  the text already uses (the leading whitespace of its second line, two spaces
  when it has one line), its line ending (`\r\n` when the text contains one) and
  its trailing newline or absence of one.
- Produces:
  `applyEdit(current: string | null, edit: Edit): { text: string } | { conflict: string, proposed?: string }`.
  `Edit` is one of:
  - `{ type: 'create', content }`: conflict `already exists` when `current` is
    not null.
  - `{ type: 'json-set', pointer, value, owned }`: conflict `file is missing`
    when `current` is null and `not valid JSON` when it does not parse. Absent
    key: set. Equal value: unchanged text. Different value: set when `owned`,
    otherwise conflict `<pointer joined by .> is <current>` with `proposed` the
    JSON of `value`.
  - `{ type: 'insert-after', pattern, content }`: unchanged when the text
    already contains `content`; conflict `anchor not found` when `pattern` (a
    RegExp source) does not match; otherwise inserts `content` after the first
    match.

- [ ] **Step 1: Write the failing tests.** `setJsonKey`: adds
      `scripts.knip = "knip"` to a two-space file, a tab file and a four-space
      CRLF file without a trailing newline; in each, removing the added line
      from the result gives back the input bytes, apart from the comma on the
      line before it. `applyEdit`: one case per bullet above, including
      `json-set` with `owned: true` replacing `"^0.7.0"` by `"^0.8.2"` and with
      `owned: false` returning
      `{ conflict: 'scripts.lint is "eslint ."', proposed: '"eslint . --max-warnings 0"' }`.
- [ ] **Step 2: Run**
      `pnpm --filter @syntopica/codeality exec vitest run     tests/install --coverage=false`.
      Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** the three modules.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(codeality): typed edits for install`.

### Task 2: Operations from findings, and the plan

**Files:**

- Create: `packages/codeality/src/install/operationsFromLegacyFix.mjs`,
  `packages/codeality/src/install/buildPlan.mjs`,
  `packages/codeality/src/install/compareOperations.mjs`
- Modify: `packages/codeality/src/doctor/runChecks.mjs`,
  `packages/codeality/src/doctor/doctorRepository.mjs` (optional `onOpen`
  callback, passed through; no change when it is absent)
- Test: `packages/codeality/tests/install/operationsFromLegacyFix.test.mjs`,
  `packages/codeality/tests/install/buildPlan.test.mjs`,
  `packages/codeality/tests/doctor/runChecks.test.mjs` (one case for `onOpen`)

**Interfaces:**

- Consumes: `applyEdit`, `contentHash` (Task 1).
- Produces: `Operation`, one of
  - `{ kind: 'file', check, subject, project, path, edit }`
  - `{ kind: 'command', check, subject, project, action: 'add' | 'update' | 'install' | 'hooks', packages?: string[] }`
    (`project` is the directory the command runs in; `packages` are `name@range`
    for `add` and names for `update`).
- Produces: `runChecks(checks, ctx, { scope, waivers, onOpen })`:
  `onOpen(check, ctx, finding)` is awaited for every finding whose status is
  `open`, after the waiver pass. `doctorRepository(repo, { ..., onOpen })`
  passes it to both the project and the repository runs.
- Produces: `operationsFromLegacyFix(finding, project): Operation[]` for a
  finding whose `fix.kind` is `auto`:
  - `set-script` and `append-to-script`: `json-set` on `<project>/package.json`,
    pointer `['scripts', name]`, `owned: false`; for `append-to-script` the
    value is the script's current value joined with `&&` when the script exists
    (so an existing script becomes a conflict with the proposed command) and the
    bare value when it does not.
  - `set-dependency`: `json-set` with `owned: true` on the field that already
    holds the name, `devDependencies` when none does.
  - `write-workflow`: `create` of `.github/workflows/ci.yml` at the repository
    root with the text `ciWorkflow` renders (`src/scaffold/ciWorkflow.mjs`).
  - `insert-coverage-thresholds`: `insert-after` on the fix's path with the
    pattern and block `applyFixes.mjs` uses today.
- Produces:
  `buildPlan({ root, collected, read }): Promise<{ files, commands, conflicts, manual }>`.
  `collected` is `[{ finding, operations }]` (`operations` is `null` when the
  finding has no plan); `read(path)` returns a file's text or `null`.
  - `files`: `[{ path, expect, post, text, operations }]`, one per path, edits
    applied in `compareOperations` order; `expect` and `post` are content
    hashes; a file whose text does not change is dropped.
  - `commands`: `[{ project, action, packages, operations }]`, one per
    `(project, action)`, packages merged, sorted and deduplicated. Any `files`
    entry that changes a dependency field of a `package.json` adds an `install`
    command for that project unless an `add` or `update` already runs there.
  - `conflicts`: `[{ check, subject, project, path, reason, proposed }]`. A
    conflict drops only its own edit; the other edits of the file stay.
  - `manual`: `[{ check, subject, project, text }]` for findings with no
    operations, `text` from `finding.fix.text`.

- [ ] **Step 1: Write the failing tests.** Adapter: one case per fix kind.
      Planner: two findings adding `scripts.knip` and `scripts.dupes` to one
      `package.json` give one `files` entry whose `text` has both and whose
      `expect` is the hash of the original; a `json-set` conflict is listed and
      the sibling edit still applies; a `set-dependency` edit yields one
      `install` command; two `add` operations in one project merge into one
      command with sorted packages; a finding without operations lands in
      `manual`; shuffling `collected` gives an identical plan.
- [ ] **Step 2: Run** the install tests. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm --filter @syntopica/codeality test`. Expected: PASS,
      with the existing `doctor` tests unchanged.
- [ ] **Step 5: Commit**
      `feat(codeality): plan operations from doctor findings`.

### Task 3: Apply a plan with a journal

**Files:**

- Create: `packages/codeality/src/install/applyPlan.mjs`,
  `packages/codeality/src/install/dirtyPaths.mjs`,
  `packages/codeality/src/install/restoreJournal.mjs`,
  `packages/codeality/src/install/writeAtomic.mjs`,
  `packages/codeality/src/install/lockfilesOf.mjs`
- Test: `packages/codeality/tests/install/applyPlan.test.mjs`

**Interfaces:**

- Consumes: the plan of Task 2.
- Produces: `dirtyPaths(root, paths): Promise<string[]>`: the paths
  `git status --porcelain -- <paths>` reports, untracked ones included.
- Produces: `writeAtomic(path, text): Promise<void>`: writes
  `<path>.codeality-tmp`, then renames it over `path`, creating parent
  directories.
- Produces: `lockfilesOf(project): string[]`: `package.json` and every lockfile
  name `detectPackageManager` knows, under `project`.
- Produces: `restoreJournal(root): Promise<string[]>`: when
  `<git dir>/codeality-install-journal.json` exists, writes every recorded file
  back (deleting the ones recorded as absent), removes the journal and returns
  the restored paths; `[]` otherwise.
- Produces:
  `applyPlan(root, plan, { allowDirty, run, commandFor }): Promise<{ status: 'applied' | 'refused' | 'failed', written: string[], ran: string[][], reason?: string }>`.
  Order: `restoreJournal`; dirty check over every file path and every
  `lockfilesOf` path of a command's project (`refused`, nothing written, unless
  `allowDirty`); record originals of all of those in the journal; for each file
  re-read and compare with `expect`
  (`failed: <path> changed since it was planned`), then `writeAtomic`; for each
  command `run(commandFor(command), { cwd })`, where a non-zero exit is
  `failed`; delete the journal. Any `failed` restores from the journal before
  returning. The journal path comes from `git rev-parse --git-dir`, so it also
  works in a worktree.

- [ ] **Step 1: Write the failing tests**, each on a `gitRepo` fixture
      (`tests/gitRepo.mjs`) with a fake `run`: applies two file edits and one
      command and leaves no journal and no `.codeality-tmp`; `refused` on a
      modified tracked file and `applied` with `allowDirty`; a file rewritten
      between `buildPlan` and `applyPlan` gives `failed` and the first file
      written is byte-identical to before; a `run` that edits `package.json` and
      `pnpm-lock.yaml` and then exits 1 gives `failed` with both restored; a
      journal left on disk is restored on the next call and reported in
      `written`'s place as `restored` (add `restored: string[]` to the result).
- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(codeality): journaled apply for install`.

### Task 4: The `install` command

**Files:**

- Create: `packages/codeality/src/cli/parseInstallArgs.mjs`,
  `packages/codeality/src/cli/runInstall.mjs`,
  `packages/codeality/src/install/planRepository.mjs`,
  `packages/codeality/src/install/renderPlan.mjs`,
  `packages/codeality/src/install/renderPlanJsonLines.mjs`,
  `packages/codeality/src/cli/resolveRepositories.mjs` (the repository and focus
  resolution `runDoctor` does today, moved out so both commands share it)
- Modify: `packages/codeality/bin/codeality.mjs`,
  `packages/codeality/src/cli/runDoctor.mjs`
- Test: `packages/codeality/tests/cli/parseInstallArgs.test.mjs`,
  `packages/codeality/tests/cli/install.test.mjs`

**Interfaces:**

- Consumes: `doctorRepository` with `onOpen`, `buildPlan`, `applyPlan`.
- Produces: `parseInstallArgs(argv)` returning `{ options }` or `{ error }`,
  with
  `{ paths: string[], workspace, root, write, json, offline, allowDirty, only, profile }`.
  `--workspace` with paths is an error; `--profile` needs a value.
- Produces:
  `planRepository(repo, { catalogs, today, lookup, only, focus, profile }): Promise<{ result, plan }>`:
  runs `doctorRepository`, collecting for each open finding
  `check.plan ? await check.plan(ctx, finding, { profile }) : finding.fix.kind === 'auto' ? operationsFromLegacyFix(finding, ctx.project.path) : null`,
  then `buildPlan`. A `plan` that throws makes the finding manual with the error
  as text.
- Produces: `renderPlan(repoName, plan, { write, outcome }): string`, grouped by
  project: `create <path>`, `edit <path>: <pointer> = <value>`,
  `run <argv joined> (in <project>)`, then `conflict` lines with the proposed
  value, then `manual` lines; `nothing to do` when all four lists are empty.
- Produces: `renderPlanJsonLines(repoName, plan): string`: one object per line,
  `{ schemaVersion: 1, repo, project, kind: 'file' | 'command' | 'conflict' | 'manual', check, subject, path, expect, post, argv, reason, proposed, text }`
  with absent fields `null`.
- Produces: `runInstall(argv, io): Promise<number>`, `io` as in `runDoctor` plus
  `run` (defaults to `execFile` without a shell, inheriting no stdin). Per
  repository: plan, render; with `--write` and a non-empty plan, `applyPlan`,
  then `planRepository` again and render what is left under `after install:`. A
  repository that throws is reported on stderr and counts as exit 3; the others
  still run.

- [ ] **Step 1: Write the failing tests.** Arguments: each flag, both errors.
      Command, in process on `gitRepo` fixtures with a catalog-pinned
      `package.json`: a dry run prints the plan, exits 1 and leaves the tree
      byte-identical (hash every file before and after); `--json` prints only
      JSON lines on stdout; `--write` on a fixture missing
      `.github/workflows/ci.yml` creates it and a second `--write` prints
      `nothing to do` for that path; two paths in two repositories are both
      planned when the first has a dirty file, and the exit code is 3; a project
      under `apps/web` gets `apps/web/package.json` as its operation path.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement**, and add the `install` line to the usage text in
      `bin/codeality.mjs`.
- [ ] **Step 4: Run** `pnpm --filter @syntopica/codeality test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(codeality): install command, dry run by default`.

### Task 5: Packages, locks and hooks through the project's manager

**Files:**

- Create: `packages/codeality/src/install/managerCommand.mjs`,
  `packages/codeality/src/install/planMissingPackage.mjs`,
  `packages/codeality/src/install/planLibrary.mjs`,
  `packages/codeality/src/install/planLockfile.mjs`,
  `packages/codeality/src/install/planHook.mjs`
- Modify: `packages/codeality/src/doctor/npmPackagesCheck.mjs`,
  `packages/codeality/src/checks/npm/librariesCheck.mjs`,
  `packages/codeality/src/checks/npm/lockfileCheck.mjs`,
  `packages/codeality/src/checks/hooks/hooksCheck.mjs` (each gains `plan`, and
  `librariesCheck` and `lockfileCheck` findings gain a machine-readable `state`
  field next to `actual` so `plan` does not parse prose),
  `packages/codeality/src/install/applyPlan.mjs` (default `commandFor`)
- Test: `packages/codeality/tests/install/managerCommand.test.mjs`,
  `packages/codeality/tests/install/planners.test.mjs`

**Interfaces:**

- Produces:
  `managerCommand(manager, command, { workspaceRoot }): string[] | null`:

  | action    | pnpm                                        | npm                                       | yarn                    | bun                                   |
  | --------- | ------------------------------------------- | ----------------------------------------- | ----------------------- | ------------------------------------- |
  | `add`     | `pnpm add -D --ignore-scripts [-w] <specs>` | `npm install -D --ignore-scripts <specs>` | `yarn add -D <specs>`   | `bun add -d --ignore-scripts <specs>` |
  | `update`  | `pnpm update --ignore-scripts <names>`      | `npm update --ignore-scripts <names>`     | `yarn up <names>`       | `bun update --ignore-scripts <names>` |
  | `install` | `pnpm install --ignore-scripts`             | `npm install --ignore-scripts`            | `yarn install`          | `bun install --ignore-scripts`        |
  | `hooks`   | `pnpm exec lefthook install`                | `npx lefthook install`                    | `yarn lefthook install` | `bunx lefthook install`               |

  `-w` only when `workspaceRoot` is true (the project is the root of a pnpm
  workspace). `null` for a manager it does not know.

- Produces the planners, each `(ctx, finding) => Operation[] | null`:
  - `planMissingPackage`: `add` of `<subject>@<expected>`.
  - `planLibrary`: `lock-behind` gives `update` of the subject in the importer's
    directory; `optional-missing` gives `add`; `installed-differs` gives
    `install`; `pin-behind` and `major-available` give `null`.
  - `planLockfile`: `missing` and `specifier-drift` give `install`; `untracked`,
    `manager-mismatch` and `manager-ambiguous` give `null`.
  - `planHook`: a `warn` finding (hook missing or not executable) gives `hooks`
    when `lefthook.yml` exists and `null` otherwise; an `error` finding (the
    hook does not run the tool) gives `null`.
- `applyPlan`'s default `commandFor` runs `detectPackageManager` in the
  command's project; a `null` name or a non-empty `conflicting` makes
  `planRepository` move the command's findings to `manual` with
  `no single package manager detected`.

- [ ] **Step 1: Write the failing tests.** The table above, row by row, and
      `null` for `deno`. Planners: one case per bullet, on findings shaped as
      the checks emit them. A project with `pnpm-lock.yaml` and `yarn.lock` and
      no `packageManager`: the missing package is manual and no command is
      planned.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `pnpm --filter @syntopica/codeality test`. Expected: PASS;
      the `doctor --json` snapshots change only by the added `state` field if a
      test pins whole findings, which it must not: `state` is not a rendered
      field.
- [ ] **Step 5: Commit**
      `feat(codeality): install packages, locks and hooks with the project's manager`.

### Task 6: Adopt a repository that has nothing

**Files:**

- Create: `scripts/sync-install-templates.mjs` (copies `eslint.config.ts`,
  `prettier.config.mjs` and `tsconfig.json` of each `templates/<name>` that has
  a `package.json` into `packages/codeality/templates/<name>/`; `--check` exits
  1 on drift), `packages/codeality/src/install/profileFor.mjs`,
  `packages/codeality/src/install/planAdoption.mjs`,
  `packages/codeality/src/install/planWiringFiles.mjs`
- Modify: root `package.json` (`sync-install-templates`,
  `sync-install-templates:check` inside `check:ci:run`),
  `packages/codeality/package.json` (`files` gains `templates`),
  `packages/codeality/src/doctor/adoptionCheck.mjs` (`plan` for npm, and its fix
  text names `codeality install --write`),
  `packages/codeality/src/scaffold/writeMissing.mjs` (the file table moves to
  `src/scaffold/wiringFiles.mjs` so both callers read it; behaviour unchanged)
- Test: `packages/codeality/tests/install/planAdoption.test.mjs`,
  `scripts/syncInstallTemplates.test.mjs`

**Interfaces:**

- Produces:
  `profileFor(deps, override): { template } | { candidates: string[] }`.
  `detectFramework` keys map to template directories: `tauri` to `tauri-app`,
  `nuxt` to `nuxt-app`, `astro` to `astro-site`, `nestjs` to `nestjs-app`,
  `nextjs` to `nextjs-app`, `vite-vue` to `vue-app`, `vite-react` to
  `vite-react-app`, `ts-package` to `ts-package`. `tanstack-start` has no
  template: it returns `{ candidates: ['vite-react-app', 'ts-package'] }`. An
  `override` that names no shipped template returns every template as
  candidates.
- Produces: `planWiringFiles(ctx): Promise<Operation[]>`: one `create` per row
  of the `writeMissing` table whose file and alternatives are all absent, with
  the same renderers; a row with an alternative present yields nothing.
- Produces: `planAdoption(ctx, finding, { profile }): Promise<Operation[]>`:
  `add` of every `catalog/npm.json` entry the project does not declare; `create`
  of the template's `eslint.config.ts`, `prettier.config.mjs` and
  `tsconfig.json` where absent (any `eslint.config.*`, any Prettier config file
  or `prettier` key, any `tsconfig.json` counts as present); `json-set`
  (`owned: false`) of `lint`, `type-check`, `format`, `format:check` and `test`
  from the template's `package.json` and of every `baselineScripts()` entry;
  `planWiringFiles`; the CI workflow `create`. With `{ candidates }` it throws
  `ambiguous profile: <candidates>; pass --profile <template>`, which
  `planRepository` lists as manual.

- [ ] **Step 1: Write the failing tests.** Sync script: after a run the copies
      equal the sources, and `--check` exits 1 once a copy is edited. Profile:
      each mapping, the TanStack candidates, a bad override. Adoption, on a
      `gitRepo` with
      `{ "name": "x", "devDependencies": { "typescript": "^6" } }` and one
      `src/index.ts`: the plan creates the three configs, the wiring files and
      the workflow, adds the five scripts, and has one `add` command naming
      every catalog package; with an existing `.eslintrc.json`-free
      `eslint.config.js` it creates no ESLint config; with an existing
      `"lint": "eslint ."` it reports no conflict for `lint` (present scripts
      are left alone at adoption) and still adds the others.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement**, run `pnpm sync-install-templates`, commit the
      copies.
- [ ] **Step 4: Run** `pnpm --filter @syntopica/codeality test` and
      `pnpm test:scripts`. Expected: PASS.
- [ ] **Step 5: Commit**
      `feat(codeality): install adopts a project from its template`.

### Task 7: Acceptance over mutated fixtures

**Files:**

- Create: `packages/codeality/tests/install/consumerFixture.mjs` (builds a
  `gitRepo` from `templates/ts-package` as an outside consumer: `workspace:*`
  replaced by the catalog ranges, a minimal `pnpm-lock.yaml` whose importer
  records each specifier, hooks installed by writing executable files under
  `.git/hooks`), `packages/codeality/tests/install/fakeManager.mjs` (a `run`
  that performs `add`, `update` and `install` on `package.json` and the fixture
  lock, and writes the hooks for `lefthook install`),
  `packages/codeality/tests/install/treeHash.mjs`
- Test: `packages/codeality/tests/install/acceptance.test.mjs`

- [ ] **Step 1: Write the tests.** The untouched fixture: `install` prints
      `nothing to do`, exits 0, and the tree hash is unchanged. Then one case
      per mutation, each asserting the dry-run plan, that `--write` with the
      fake manager leaves `doctor` with no open error, that only the named files
      changed, and that a second `--write` plans nothing:
  - `@syntopica/prettier-config` removed: one `add`; `package.json` and
    `pnpm-lock.yaml` change.
  - `.github/workflows/ci.yml` deleted: one `create`.
  - the lock resolves `@syntopica/eslint-config` one patch behind the lookup's
    latest: one `update`; only the lock changes.
  - `.git/hooks/pre-commit` without the executable bit: one `hooks` command.
  - `"lint": "eslint src"`: a conflict proposing `eslint src --max-warnings 0`,
    no operation, exit 1, tree unchanged.
  - a preset removed from `eslint.config.ts`, and an expired waiver in
    `baseline.exceptions.json`: manual, no operation, exit 1, tree unchanged.
- [ ] **Step 2: Run** the test; fix what it finds in the modules of Tasks 1-6,
      each defect with its own unit test.
- [ ] **Step 3: Run** `pnpm --filter @syntopica/codeality test`. Expected: PASS.
- [ ] **Step 4: Commit**
      `test(codeality): install acceptance over mutated fixtures`.

### Task 8: Docs and release

**Files:**

- Modify: `packages/codeality/README.md` (an `install` section: dry run,
  `--write`, `--allow-dirty`, `--profile`, ownership, exit codes),
  `packages/codeality/CHANGELOG.md` (`## 0.2.0`),
  `packages/codeality/package.json` (`0.2.0`),
  `packages/codeality/src/cli/explainCheck.mjs` (a check with `plan` says what
  install does for it), root `CLAUDE.md` is not touched (plan 5 owns guidance)

- [ ] **Step 1:** Write the docs and the changelog entry. No
      `### Action     required`: nothing existing changes.
- [ ] **Step 2: Run** `pnpm sync-versions` and `pnpm check:ci`. Expected:
      exit 0.
- [ ] **Step 3: Try it for real, dry run only:**
      `node packages/codeality/bin/codeality.mjs install` in this repository and
      in two consumers under `~/p`; hash each tree before and after. Expected:
      identical hashes. A wrong plan is a defect fixed here with a regression
      test.
- [ ] **Step 4: Commit and push** `chore(codeality): release 0.2.0`.
- [ ] **Step 5: Release.** `gh workflow run publish.yml -f package=codeality`,
      `gh run watch`, annotated tag `codeality@0.2.0`, `pnpm release:check`.
