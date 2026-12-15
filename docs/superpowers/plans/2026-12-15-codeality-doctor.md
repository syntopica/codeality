# `codeality doctor` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `@syntopica/codeality` with a read-only `codeality doctor`
(single repository and `--workspace`) that covers today's checks plus the P0
additions, with `create-baseline` and `baseline-estate` kept as wrappers.

**Architecture:** The engine under `packages/create-baseline/bin/*` moves with
`git mv` to `packages/codeality/src/*`, unchanged, and keeps powering the legacy
entry points. `doctor` adds a layer on top: discovery, a check runner with
`requires`/`blocked`, a uniform finding model, renderers, and new checks. Legacy
findings `{ id, level, message, detail, fix }` are adapted, not rewritten.

**Tech Stack:** Node 20+ ESM `.mjs` (no build step), vitest, `yaml` (workflows,
pnpm lock, lefthook), `jsonc-parser` (tsconfig), `oxc-parser` (static read of
`eslint.config.*`), global `fetch` for registries.

**Spec:** `docs/superpowers/specs/2026-12-15-codeality-cli-design.md`

This is plan 1 of 4. Plan 2: `install`. Plan 3: `doctor` P1/P2 checks. Plan 4:
field test over `~/p`, consumer fixes, agent guidance (spec delivery steps 5-7).

## Global Constraints

- One exported unit and one responsibility per file; explicit imports; no
  grab-bag modules (repository `CLAUDE.md` and `eslint-plugin-code-policy`).
- `doctor` writes nothing, executes no project code, imports no project config,
  runs no hook, writes no stamp. It may run read-only `git` commands and HTTPS
  GETs to npm, PyPI, pub.dev, `proxy.golang.org` and
  `git ls-remote https://github.com/syntopica/codeality`.
- Finding fields:
  `schemaVersion, repo, project, ecosystem, id, subject, severity, status, expected, actual, evidence[{path,line}], fix`.
  `severity` is `error|warn|info`; `status` is `open|waived|blocked|unknown`.
- Exit codes: `0` nothing `open`/`blocked` at error severity; `1` any `open` or
  `blocked` error, warnings too under `--strict`, `unknown` too under
  `--strict`; `2` invalid invocation or unreadable configuration; `3` the run
  could not complete. Workspace mode returns the highest.
- A project is "fully wired" only with zero `open`, `blocked` and `unknown`
  findings; `waived` is allowed.
- `--json`: one object per line on stdout, deterministic order, nothing else on
  stdout; counts on stderr.
- `baseline.exceptions.json` keeps `{ id: { reason, expires? } }` and gains
  optional `project` and `subject`.
- Workspace opt-out file: `<root>/codeality-workspace.json`,
  `{ "ignore": [{ "path": "mempalace", "reason": "..." }] }`.
- Package: `@syntopica/codeality`, version `0.1.0`, bin `codeality`,
  `engines.node >=20`, published through `publish.yml` (OIDC).
- `create-baseline` keeps flags and output byte-for-byte, except the audit gate
  fix of Task 5; `--fix`/`--write` keep writing immediately with today's scope.

## Review Focus

- A repository with only `pyproject.toml` (no `package.json`): no npm finding
  may appear, Python checks must. Pinned in Task 4.
- A monorepo declaring the baseline only in `apps/*/package.json`: libraries are
  found in the right importer, not reported missing. Pinned in Task 7.
- Registry timeout or HTTP 5xx: freshness becomes `unknown`, never pass, and the
  run still exits within the timeout budget. Pinned in Task 6.
- `eslint.config.ts` built dynamically (spread of a variable, conditional,
  function from a local file): result `unknown`, never pass. Pinned in Task 11.
- Linked worktrees and nested checkouts under the workspace: each Git common dir
  is scanned once; `.git` as a file is followed for hooks. Pinned in Tasks 4
  and 10.

---

### Task 1: Create the package and move the engine

**Files:**

- Create:
  `packages/codeality/{package.json,README.md,CHANGELOG.md,LICENSE,vitest.config.ts,eslint.config.ts}`
- Move (`git mv`):
  `packages/create-baseline/bin/{conformance,scaffold,estate,python,dart,go,swift}/`
  to `packages/codeality/src/`
- Move: `packages/create-baseline/tests/*` to `packages/codeality/tests/`
- Move and rename:
  `packages/create-baseline/{baseline,python,dart,go,swift}-versions.json` to
  `packages/codeality/catalog/{npm,python,dart,go,swift}.json`
- Create: `packages/codeality/src/legacy/createBaselineMain.mjs` (body of
  today's `bin/create-baseline.mjs`), `src/legacy/baselineEstateMain.mjs` (body
  of `bin/baseline-estate.mjs`), `src/catalog/readCatalog.mjs`
- Modify: `packages/create-baseline/bin/create-baseline.mjs`,
  `bin/baseline-estate.mjs` (one import each),
  `packages/create-baseline/package.json` (dependency
  `@syntopica/codeality: workspace:*`, `files`),
  `scripts/sync-versions.mjs:107-124`, `knip.config.ts:37-40`,
  `.github/workflows/publish.yml:21-31`, root `package.json` (`estate`,
  `conformance`)

**Interfaces:**

- Produces:
  `readCatalog(name: 'npm'|'python'|'dart'|'go'|'swift'|'rust') -> Promise<Record<string,string>>`
  in `src/catalog/readCatalog.mjs`, resolving `catalog/<name>.json` relative to
  the package.
- Produces: package `exports` `"./legacy/create-baseline"` and
  `"./legacy/baseline-estate"`, each a module whose top-level runs `main()`.

- [ ] **Step 1: Capture the before-output**

Run:
`node packages/create-baseline/bin/create-baseline.mjs --check > $SCRATCH/before-check.txt; echo $? >> $SCRATCH/before-check.txt; node packages/create-baseline/bin/baseline-estate.mjs ~/p > $SCRATCH/before-estate.txt 2>&1; echo $? >> $SCRATCH/before-estate.txt`
Expected: both files written (`$SCRATCH` = the session scratchpad).

- [ ] **Step 2: Move files with `git mv`, add `catalog/rust.json`** holding
      `{"cargo-baseline": "<version in packages/cargo-baseline/Cargo.toml>"}`,
      update every relative import and the catalog paths (`PACKAGE_ROOT` reads
      become `readCatalog`).

- [ ] **Step 3: Point `sync-versions` at the new catalog paths**, add the rust
      target read from `packages/cargo-baseline/Cargo.toml`, and add
      `@syntopica/test-quality`, `@syntopica/ui-quality`,
      `@syntopica/db-quality` to a new `catalog/npm-optional.json` (kept apart
      so `--check` does not require them).

- [ ] **Step 4: Run the moved tests**

Run: `pnpm --filter @syntopica/codeality test && pnpm sync-versions:check`
Expected: all moved tests PASS; "derived files are in sync".

- [ ] **Step 5: Parity check**

Run Step 1's commands again into `after-*.txt`;
`diff before-check.txt after-check.txt && diff before-estate.txt after-estate.txt`
Expected: no diff.

- [ ] **Step 6: `pnpm check:ci`**, expected exit 0. Add `codeality` to
      `publish.yml` options and `release:check` picks it up from `packages/*`
      (verify it lists the package).

- [ ] **Step 7: Commit**
      `refactor(codeality): move the baseline engine into @syntopica/codeality`

### Task 2: Finding model, exit code and renderers

**Files:**

- Create: `packages/codeality/src/doctor/toFinding.mjs`, `exitCodeFor.mjs`,
  `renderJsonLines.mjs`, `renderHuman.mjs`, `sortFindings.mjs`
- Test:
  `packages/codeality/tests/doctor/{toFinding,exitCodeFor,renderJsonLines,renderHuman}.test.mjs`

**Interfaces:**

- Produces:
  `toFinding(legacy: {id,level,message,detail?,fix?,subject?,evidence?,status?,expected?,actual?}, scope: {repo,project,ecosystem}) -> Finding`;
  `level` maps to `severity`; `status` defaults to `open`; `fix` becomes
  `{kind:'auto'|'manual', ...}` (`auto` when legacy `fix` is set).
- Produces:
  `exitCodeFor(findings: Finding[], {strict: boolean, incomplete: boolean}) -> 0|1|3`.
- Produces: `sortFindings(findings) -> Finding[]` ordered by repo, project,
  severity (error, warn, info), id, subject.
- Produces: `renderJsonLines(findings) -> string`,
  `renderHuman(findings) -> string` (groups by repo then project; waived listed
  after with reason).

- [ ] **Step 1: Write failing tests**

```js
test('blocked error exits 1, unknown exits 0 unless strict', () => {
  expect(
    exitCodeFor([f({ severity: 'error', status: 'blocked' })], {
      strict: false,
    }),
  ).toBe(1)
  expect(
    exitCodeFor([f({ severity: 'error', status: 'unknown' })], {
      strict: false,
    }),
  ).toBe(0)
  expect(
    exitCodeFor([f({ severity: 'error', status: 'unknown' })], {
      strict: true,
    }),
  ).toBe(1)
  expect(
    exitCodeFor([f({ severity: 'warn', status: 'open' })], { strict: true }),
  ).toBe(1)
  expect(
    exitCodeFor([f({ severity: 'error', status: 'waived' })], { strict: true }),
  ).toBe(0)
  expect(exitCodeFor([], { strict: false, incomplete: true })).toBe(3)
})
test('json lines: one object per line, schemaVersion 1, sorted', () => {
  const out = renderJsonLines([b, a]).trimEnd().split('\n').map(JSON.parse)
  expect(out.map((x) => x.id)).toEqual([a.id, b.id])
  expect(out.every((x) => x.schemaVersion === 1)).toBe(true)
})
```

- [ ] **Step 2: Run**
      `pnpm --filter @syntopica/codeality exec vitest run tests/doctor` - FAIL
      (modules missing).
- [ ] **Step 3: Implement the five modules.**
- [ ] **Step 4: Run** - PASS.
- [ ] **Step 5: Commit**
      `feat(codeality): finding model, exit codes and renderers`

### Task 3: Check runner with blocked prerequisites and scoped waivers

**Files:**

- Create: `packages/codeality/src/doctor/runChecks.mjs`,
  `src/doctor/matchWaiver.mjs`
- Modify: `packages/codeality/src/conformance/loadExceptions.mjs` (accept
  optional `project`, `subject`; flag unused waivers)
- Test: `tests/doctor/runChecks.test.mjs`, `tests/doctor/matchWaiver.test.mjs`,
  extend `tests/loadExceptions.test.mjs`

**Interfaces:**

- Consumes: `Finding` (Task 2).
- Produces: check descriptor
  `{ id, ecosystem, scope:'repository'|'project', requires?: string[], applies(ctx) -> boolean, inspect(ctx) -> legacy[] | Promise<legacy[]> }`.
- Produces: `runChecks(checks, ctx, {scope, exceptions}) -> Promise<Finding[]>`:
  a check whose `requires` names a check that produced an `open` error emits one
  `blocked` finding `{id: '<check id>', actual: 'blocked by <id>'}` instead of
  running; a throwing check emits `status:'unknown'` with the error message, the
  rest continue.
- Produces: `matchWaiver(finding, waivers) -> waiver|null`; a waiver with
  `project`/`subject` beats one without; unused waivers become
  `exceptions:unused` warnings.

- [ ] **Step 1: Failing tests**: a missing-package check fails, a dependent
      `gate` check is `blocked`, an independent check still runs; a throwing
      check yields `unknown`; scoped waiver wins; unused waiver reported.
- [ ] **Step 2: Run** - FAIL. **Step 3: Implement.** **Step 4: Run** - PASS.
- [ ] **Step 5: Commit**
      `feat(codeality): check runner with blocked prerequisites and scoped waivers`

### Task 4: Discovery, workspace config and the `doctor` command

**Files:**

- Create: `packages/codeality/bin/codeality.mjs`, `src/cli/parseDoctorArgs.mjs`,
  `src/cli/runDoctor.mjs`, `src/discovery/findGitRoot.mjs`,
  `src/discovery/discoverRepositories.mjs`, `src/discovery/detectProjects.mjs`,
  `src/discovery/readWorkspaceConfig.mjs`, `src/doctor/legacyChecks.mjs`,
  `src/doctor/renderEstateTable.mjs`
- Test: `tests/discovery/*.test.mjs`, `tests/cli/doctor.test.mjs` (spawns the
  bin against temp repos)

**Interfaces:**

- Produces: `findGitRoot(path) -> Promise<{root, commonDir}>` via
  `git rev-parse --show-toplevel --git-common-dir`.
- Produces:
  `discoverRepositories(root, {ignore}) -> Promise<{repos: Repo[], ignored: {path,reason}[]}>`,
  `Repo = {name, root, commonDir}`; walks directories (skips `node_modules`,
  `.git`, dot and build dirs, symlinks), dedupes by `commonDir`.
- Produces: `detectProjects(repoRoot) -> Promise<Project[]>`,
  `Project = {path, ecosystem:'npm'|'python'|'dart'|'go'|'rust'|'swift', adopted:boolean}`
  using the existing `find*Consumers` markers for `adopted`, and manifest
  presence (`package.json`, `pyproject.toml`, `pubspec.yaml`, `go.mod`,
  `Cargo.toml`, `Package.swift`) for detection. Nested workspace members of an
  npm root are part of that root, not projects.
- Produces: `legacyChecks(ecosystem) -> CheckDescriptor[]` wrapping today's
  runners (`runConformance`, `runPythonConformance`, `runDartConformance`,
  `runGoConformance`, `runSwiftConformance`) as descriptors, plus `npm:packages`
  (today's missing-package test from `createBaselineMain`, now a finding that
  does not stop the run).
- Produces: `runDoctor(argv) -> Promise<number>` (exit code). Flags: `[path]`,
  `--workspace [root]` (default `$HOME/p`), `--json`, `--offline`, `--strict`,
  `--only <ecosystem|check-id>`.
- Produces: `renderEstateTable(results) -> string`: one row per project, columns
  per check area, totals line
  `N projects: X fully wired, Y not adopted, Z unsupported, W ignored`.

- [ ] **Step 1: Failing tests**: (a) a temp repo with only `pyproject.toml`
      declaring `syntopica-codeality-py` yields Python findings and zero npm
      findings; (b) a repo missing `@syntopica/eslint-config` still reports
      `lint` and `ci` findings (today `--check` stops); (c) `--workspace` over a
      temp root with an adopted repo, an unadopted `package.json` repo, a repo
      listed in `codeality-workspace.json` and a linked worktree of the first
      repo: the table has 2 counted rows (1 "not adopted"), 1 ignored, the
      worktree not repeated; (d) `--json` prints only JSON lines.
- [ ] **Step 2: Run** - FAIL. **Step 3: Implement.** **Step 4: Run** - PASS.
- [ ] **Step 5: Smoke:** `node packages/codeality/bin/codeality.mjs doctor` in
      this repo exits 0; `doctor --workspace ~/p` prints the table. Save the
      output to `$SCRATCH/doctor-v1.txt`.
- [ ] **Step 6: Commit**
      `feat(codeality): doctor command with discovery and workspace mode`

### Task 5: Gates match commands, not words

**Files:**

- Create: `packages/codeality/src/conformance/gates.mjs`
- Modify: `src/conformance/checkGateCoverage.mjs:5-40` (import `GATES` from
  `gates.mjs`)
- Test: `tests/checkGateCoverage.test.mjs`

**Interfaces:**

- Produces: `GATES: {id, script, tool: RegExp, when?: (deps) => boolean}[]`.
  `audit` becomes
  `/\b(?:pnpm|npm|yarn|bun)\s+audit\b|\bbaseline-audit\b|\bosv-scanner\b/`. New
  gate `test-audit`: script `test:audit`, tool
  `/\bcodeality-test\b(?:\s+--project\s+\S+)?\s+check\b/`,
  `when: deps => '@syntopica/test-quality' in deps`.

- [ ] **Step 1: Failing tests**: `check:ci` = `pnpm test && pnpm test:audit`
      with `test:audit` = `codeality-test check` reports `gate:audit`;
      `pnpm audit --prod` satisfies it; `baseline-audit --level moderate`
      satisfies it; `test-audit` required only when `@syntopica/test-quality` is
      declared.
- [ ] **Step 2: Run** - FAIL. **Step 3: Implement.** **Step 4: Run** - PASS, and
      Task 1 Step 5 parity diff is re-run: the only allowed differences are
      repositories whose `audit` gate was falsely satisfied; list them in the
      commit body.
- [ ] **Step 5: Commit**
      `fix(codeality): match the dependency audit gate by command`

### Task 6: Version lookup

**Files:**

- Create: `packages/codeality/src/versions/createVersionLookup.mjs`,
  `fetchNpmLatest.mjs`, `fetchPypiLatest.mjs`, `fetchPubLatest.mjs`,
  `fetchGoLatest.mjs`, `listCodealityTags.mjs`, `compareSemver.mjs`
- Test: `tests/versions/*.test.mjs` (inject `fetch` and `exec` fakes; no
  network)

**Interfaces:**

- Produces:
  `createVersionLookup({offline, fetch, exec, timeoutMs = 5000}) -> (ecosystem, name) -> Promise<{version: string|null, source: 'registry'|'catalog', status: 'ok'|'unknown', reason?}>`.
  Memoizes per `(ecosystem,name)` for the run. Endpoints:
  `https://registry.npmjs.org/<name>` `dist-tags.latest`;
  `https://pypi.org/pypi/<name>/json` newest non-yanked, non-prerelease;
  `https://pub.dev/api/packages/<name>` `latest.version`;
  `https://proxy.golang.org/<module>/@latest`; tags `cargo-baseline-v*` and
  `codeality-swift-v*` from
  `git ls-remote --tags https://github.com/syntopica/codeality`. One retry, then
  `status:'unknown'` with the catalog version as fallback.
- Produces: `compareSemver(a, b) -> -1|0|1`, prerelease lower than release.

- [ ] **Step 1: Failing tests**: npm happy path; HTTP 503 then 503 gives
      `unknown` + catalog version; `offline:true` never calls `fetch`; second
      call for same name calls `fetch` once; PyPI skips `2.0.0rc1` and yanked;
      timeout after `timeoutMs` gives `unknown`.
- [ ] **Step 2-4: Run FAIL, implement, run PASS.**
- [ ] **Step 5: Commit**
      `feat(codeality): registry version lookup with offline fallback`

### Task 7: npm libraries check

**Files:**

- Create: `packages/codeality/src/checks/npm/librariesCheck.mjs`,
  `src/npm/readImporters.mjs`, `src/npm/readInstalledVersion.mjs`,
  `src/npm/readPnpmLock.mjs`
- Test: `tests/checks/npm/librariesCheck.test.mjs`

**Interfaces:**

- Consumes: `createVersionLookup` (Task 6), `readCatalog('npm')`,
  `readCatalog('npm-optional')`.
- Produces: `readImporters(root) -> Promise<{path, manifest, deps}[]>` (root
  plus workspace members, via the moved `workspaceRoots`).
- Produces:
  `readPnpmLock(root) -> Promise<{importers: Record<path, Record<name,{specifier,version}>>}|null>`
  (also used by Task 8).
- Produces: check id `npm:libraries`, findings per subject (package name):
  `missing` (error, required by catalog and absent from every importer),
  `below-floor` (error, legacy `checkVersionRanges` semantics), `lock-behind`
  (warn: range admits the registry latest, lock resolves older),
  `installed-differs` (warn: `node_modules/<name>/package.json` version not the
  locked one), `major-available` (info, `actual` names the version,
  `fix.kind:'manual'` until a migration record exists), `optional-missing`
  (warn: `@syntopica/test-quality` absent where `vitest` or `jest` is declared).
  Freshness subjects get `status:'unknown'` when the lookup is `unknown`.

- [ ] **Step 1: Failing tests**: monorepo with the baseline only in
      `apps/web/package.json` reports no `missing`; `^0.8.0` locked at `0.8.0`
      with registry `0.8.1` yields `lock-behind`; lookup `unknown` yields
      `unknown` status, not pass; `vitest` without `test-quality` yields
      `optional-missing`.
- [ ] **Step 2-4: FAIL, implement, PASS.**
- [ ] **Step 5: Commit**
      `feat(codeality): npm libraries check against lock, install and registry`

### Task 8: Lockfile check

**Files:**

- Create: `packages/codeality/src/checks/npm/lockfileCheck.mjs`,
  `src/npm/detectPackageManager.mjs`
- Test: `tests/checks/npm/lockfileCheck.test.mjs`

**Interfaces:**

- Produces:
  `detectPackageManager(root) -> {name:'pnpm'|'npm'|'yarn'|'bun'|null, source:'packageManager'|'lockfile', conflicting: string[]}`.
- Produces: check id `npm:lockfile`: `missing` (error), `untracked` (error,
  `git ls-files --error-unmatch`), `manager-mismatch` (error: `packageManager`
  says pnpm, `package-lock.json` present), `specifier-drift` (error, pnpm only:
  an importer's `specifier` differs from the manifest range; npm/yarn/bun lock
  content drift is `unknown` in this plan).

- [ ] **Step 1-4: Tests** for each finding plus a clean pnpm workspace; FAIL,
      implement, PASS.
- [ ] **Step 5: Commit**
      `feat(codeality): lockfile presence, tracking and specifier drift`

### Task 9: CI tracing

**Files:**

- Create: `packages/codeality/src/ci/parseWorkflow.mjs`,
  `src/ci/automaticTriggers.mjs`, `src/ci/traceWorkflows.mjs`,
  `src/checks/ci/ciGatesCheck.mjs`, `src/checks/ci/ciTriggerCheck.mjs`
- Test: `tests/ci/*.test.mjs`, `tests/checks/ci/*.test.mjs`

**Interfaces:**

- Produces:
  `parseWorkflow({name, text}) -> {name, on, jobs, lineOf(path: string[]) -> number}`
  using `yaml` with `LineCounter`.
- Produces: `automaticTriggers(on) -> string[]` handling string, list and map
  forms; automatic = `push`, `pull_request`, `pull_request_target`,
  `merge_group`, `schedule`.
- Produces:
  `traceWorkflows(workflows) -> {commands: {text, workflow, job, step, line, workingDirectory, automatic: boolean, enforcing: boolean}[]}`;
  follows `uses: ./.github/workflows/<f>.yml` callers; `enforcing` false when
  the step or job has `continue-on-error: true` or the `run` ends in
  `|| true`/`|| exit 0`.
- Produces: check `ci:gates` (`requires: ['ci:trigger']`, so a repository with
  no automatic workflow gets one root finding instead of one per gate): each
  `GATES` entry (Task 5) must be reached by an automatic enforcing command,
  directly or through script expansion (moved `expandScripts`); a gate reached
  only by manual or non-enforcing commands is `open` with
  `actual: 'manual only'` or `'not enforcing'`. Check `ci:trigger`: no automatic
  workflow at all is an error.

- [ ] **Step 1: Failing tests**: `on: workflow_dispatch` with `gitleaks detect`
      and `pnpm audit` inline (the vexa case) gives `ci:gates` `secrets` and
      `audit` as `manual only`, not "never invoked"; `pnpm check:ci || true`
      gives `not enforcing`; a caller `uses: ./.github/workflows/quality.yml` on
      `push` makes the called jobs automatic; `on: [push, pull_request]` list
      form is automatic.
- [ ] **Step 2-4: FAIL, implement, PASS.**
- [ ] **Step 5: Commit** `feat(codeality): trace CI from trigger to command`

### Task 10: Hooks

**Files:**

- Create: `packages/codeality/src/hooks/readHookState.mjs`,
  `src/hooks/readLefthookCommands.mjs`, `src/checks/hooks/hooksCheck.mjs`
- Test: `tests/hooks/*.test.mjs`, `tests/checks/hooks/hooksCheck.test.mjs` (temp
  git repos via `git init`, `git worktree add`)

**Interfaces:**

- Produces:
  `readHookState(repoRoot) -> {hooksDir, configured: boolean, hooks: Record<'pre-commit'|'commit-msg'|'pre-push', {exists, executable, manager:'lefthook'|'husky'|'custom'|null}>}`;
  `hooksDir` from `git rev-parse --git-path hooks` (honours `core.hooksPath` and
  worktrees).
- Produces: `readLefthookCommands(repoRoot) -> Record<hook, string[]>|null` from
  `lefthook.yml`/`.lefthook.yml` (`commands.*.run`, `jobs[].run`).
- Produces: check `hooks` (repository scope), subjects per hook: wiring findings
  (`lefthook.yml` lacks pre-commit lint/format =
  `/\b(eslint|oxlint|prettier)\b/`, commit-msg `commitlint`, pre-push
  `gitleaks`) are `error`; local installation findings (hook file missing or not
  executable) are `warn` with `actual` naming the file. A `custom` dispatcher is
  reported, never judged by content beyond the three patterns.

- [ ] **Step 1: Failing tests**: worktree (`.git` file) resolves the common
      hooks dir; `core.hooksPath=.githooks` honoured; non-executable hook gives
      `warn`; lefthook.yml with pre-commit only (the cristiandeluxe-dev case)
      gives `commit-msg` and `pre-push` errors.
- [ ] **Step 2-4: FAIL, implement, PASS.**
- [ ] **Step 5: Commit** `feat(codeality): check what each git hook runs`

### Task 11: ESLint rules, statically

**Files:**

- Create: `packages/codeality/src/eslint/readEslintConfig.mjs`,
  `src/eslint/presetsForFramework.mjs`, `src/checks/npm/eslintPresetsCheck.mjs`,
  `src/checks/npm/eslintOverridesCheck.mjs`
- Test: `tests/eslint/*.test.mjs`, `tests/checks/npm/eslint*.test.mjs` (config
  text fixtures as strings)

**Interfaces:**

- Produces:
  `readEslintConfig(root) -> Promise<{path, presets: {subpath, factory, line}[], overrides: {rule, severity:'off'|'warn'|'error', line, reason: string|null}[], dynamic: boolean}|null>`:
  parses `eslint.config.{ts,mts,js,mjs,cjs}` with `oxc-parser`; `presets` are
  calls to factories imported from `@syntopica/eslint-config/<subpath>`;
  `overrides` are string-literal keys in `rules:` objects with
  `0|1|'off'|'warn'` or `['off', ...]`; `reason` is the comment immediately
  above the entry or its object; `dynamic` is true when the exported array
  contains a spread or element that is not a preset call or an object literal.
- Produces: `presetsForFramework(framework) -> string[]` (from the moved
  `detectFramework`: e.g. `nuxt -> ['base','vue','nuxt']`; read the mapping from
  the templates' `eslint.config.ts`).
- Produces: checks `eslint:presets` (error per missing subpath, `unknown` when
  `dynamic`) and `eslint:overrides` (rule of a baseline preset or
  `code-policy/*` turned `off`/`warn`: `error` without reason, `info` with
  reason).

- [ ] **Step 1: Failing tests**: `scribe`-style hand-built config without
      presets gives `eslint:presets` errors; `'unicorn/filename-case': 'off'`
      without a comment is an error, with `// generated route names` above it is
      info; `export default [...base, ...extra]` where `extra` comes from a
      local import gives `unknown`; templates' own configs (read from
      `templates/*/eslint.config.ts`) give zero findings.
- [ ] **Step 2-4: FAIL, implement, PASS.**
- [ ] **Step 5: Commit**
      `feat(codeality): read eslint presets and overrides without executing the config`

### Task 12: Migrations

**Files:**

- Create: `packages/test-quality/migrations.json`,
  `packages/codeality/src/migrations/evaluatePredicate.mjs`,
  `src/migrations/applicableRecords.mjs`, `src/checks/migrationsCheck.mjs`,
  `scripts/check-migrations.mjs`
- Modify: `scripts/sync-versions.mjs` (aggregate every
  `packages/*/migrations.json` into
  `packages/codeality/catalog/migrations.json`), root `package.json`
  (`release:check` also runs `check-migrations`),
  `packages/test-quality/package.json` `files`
- Test: `tests/migrations/*.test.mjs`, `tests/checks/migrationsCheck.test.mjs`,
  `scripts` test via a fixture CHANGELOG

**Interfaces:**

- Record:
  `{id, package, version, summary, applies: Predicate, verify: Predicate, manual?: string}`.
- Predicate (closed set): `{all: P[]}`, `{any: P[]}`, `{not: P}`,
  `{dependencyDeclared: name}`, `{dependencyAtLeast: {name, version}}`,
  `{fileExists: path}`, `{scriptInvokes: {pattern}}` (regex over expanded
  scripts reachable from CI, via Task 9), `{manualReceipt: id}` (true when
  `baseline.exceptions.json` waives `migration:<id>`).
- Produces: `evaluatePredicate(p, ctx) -> boolean`; unknown keys throw (the
  check then reports `unknown`).
- Produces: `applicableRecords(records, {package, from, to}) -> Record[]` where
  `from` is the `.baseline-versions.json` stamp or `0.0.0`, `to` the installed
  version.
- Produces: check `migration` (subject = record id): `applies && !verify` is
  `error` with `expected: record.summary`.
- Records: `test-quality-0.8.0-run-check` (applies:
  `dependencyAtLeast test-quality 0.8.0`; verify:
  `scriptInvokes codeality-test( --project \S+)? check`);
  `test-quality-0.8.1-per-project` (applies:
  `all[dependencyAtLeast 0.8.1, not dependencyDeclared vitest]`; verify:
  `scriptInvokes codeality-test --project \S+ check`).
- `check-migrations.mjs`: every `## <version>` section with
  `### Action required` in `packages/*/CHANGELOG.md` must have a record with
  that `package` and `version`; exit 1 listing the gaps.

- [ ] **Step 1: Failing tests**: monorepo root without vitest on 0.8.1 running
      plain `codeality-test check` gives the 0.8.1 error; adding
      `--project apps/web` clears it; a waiver
      `migration:test-quality-0.8.0-run-check` satisfies `manualReceipt`;
      `check-migrations` fails on a fixture changelog with an unrecorded Action
      required.
- [ ] **Step 2-4: FAIL, implement, PASS.** `pnpm sync-versions:check` and
      `node scripts/check-migrations.mjs` both exit 0.
- [ ] **Step 5: Commit**
      `feat(codeality): release migrations as persistent checks`

### Task 13: Tool freshness for the other ecosystems

**Files:**

- Create: `packages/codeality/src/checks/toolFreshnessCheck.mjs`,
  `src/discovery/findRustConsumers.mjs`
- Modify: `src/doctor/legacyChecks.mjs` (register freshness and the rust row)
- Test: `tests/checks/toolFreshnessCheck.test.mjs`,
  `tests/discovery/findRustConsumers.test.mjs`

**Interfaces:**

- Consumes: `createVersionLookup` (Task 6); the pins today's runners already
  parse (Python `uv.lock`, Dart pubspec and activation, Go and Swift CI refs).
- Produces: check `tool:freshness` per ecosystem, subject = tool name: pinned
  older than registry latest is `warn` (`error` when a migration record between
  the two applies); lookup `unknown` gives `unknown`. Rust: project adopted when
  `baseline.toml` is present; pin read from the CI
  `cargo install ... --tag cargo-baseline-v<x>` or `--git` ref; unpinned is an
  error.

- [ ] **Step 1-4: Tests** with a fake lookup for each ecosystem and one unpinned
      Rust CI; FAIL, implement, PASS.
- [ ] **Step 5: Commit**
      `feat(codeality): tool freshness for python, dart, go, swift and rust`

### Task 14: Docs, estate comparison, release

**Files:**

- Modify: `packages/codeality/README.md`, `CHANGELOG.md` (`## 0.1.0`),
  `packages/create-baseline/README.md` (points at `codeality`),
  `packages/create-baseline/CHANGELOG.md` (`## 0.13.0`: engine moved, no
  behaviour change, audit gate fix), root `README.md:21-22`,
  `docs/migration.md:45-48`, root `CLAUDE.md` (valid `package` values gain
  `codeality`)
- Create: `packages/codeality/src/cli/explainCheck.mjs` and
  `codeality explain <id>` wiring (reads each descriptor's `description` field,
  added to every descriptor in this task)

- [ ] **Step 1: Estate comparison.** Run
      `node packages/codeality/bin/codeality.mjs doctor --workspace ~/p > $SCRATCH/doctor-final.txt`
      and diff its per-project verdicts against `$SCRATCH/before-estate.txt`.
      Write every difference with its cause (new check, fixed matcher, newly
      counted unadopted repo, ignored repo) into `$SCRATCH/estate-diff.md`.
      Expected: no unexplained difference; any defect found is fixed with a
      regression test before continuing.
- [ ] **Step 2: Bump** `create-baseline` to `0.13.0`; `pnpm sync-versions`;
      `pnpm check:ci` exit 0; `pnpm release:check` lists
      `@syntopica/codeality 0.1.0` as unpublished only.
- [ ] **Step 3: Commit and push**
      `docs(codeality): document doctor and the create-baseline wrappers`.
- [ ] **Step 4: Release (owner action first).** The owner registers the trusted
      publisher for `@syntopica/codeality` on npmjs.com (organization
      `syntopica`, repository `codeality`, workflow `publish.yml`, no
      environment). Then `gh workflow run publish.yml -f package=codeality`,
      `gh run watch`, then `-f package=create-baseline`, then
      `pnpm release:check` and tag both. Ask the owner before triggering the
      publishes.
