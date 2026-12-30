# Changelog

## Unreleased

- `check` reads the shell script files lefthook runs (`scripts:` and `script:`
  entries), so what they run is judged like a `run:` line.
- `check` reads the lefthook config as lefthook does: any of its file names
  (`.lefthook.yml`, `.config/lefthook.toml` and the rest) with the local files
  it `extends`. What it cannot read, a developer's `lefthook-local` included, is
  named in a `lefthook-unread` observation, and a file that does not parse exits
  2 under its own name.
- `affected` counts a test file only when one of its tests passed or failed. A
  run whose tests were all skipped now ends saying the changes are untested.
- `affected` and `measure` no longer write their JSON report over the project's
  own report file when its Vitest config sets `outputFile` to a string or as an
  option of the `json` reporter, and both say so when Vitest writes no report.

## 0.10.0

### Action required

- `affected` exits 2 on a key `codeality-test.json` does not know. A mistyped
  `widen` used to run fewer tests than the project asked for.
- The `ignore`, `widen` and `map` globs of `codeality-test.json` now match files
  and folders whose name starts with a dot, and accept a leading `./`. A `widen`
  over a fixture folder used to skip its `.github` files. An `ignore` such as
  `config/**` now also leaves out the dotfiles below it: narrow it if a test
  depends on them.
- `measure` now exits 1 with `suite-failed` when the suite it runs fails. It
  used to print the timings of a failed run and exit 0. Fix the suite before
  reading its measurements.
- `uncached-hook-lint` reads more hook forms: lefthook `jobs` and nested groups,
  package managers and `npx` in front of the tool (`yarn run eslint` and
  `bun run prettier` too), the `pre` and `post` scripts around each script,
  ESLint or Prettier on `.` beside `{staged_files}`, and `--cache-location`
  without `--cache`, which caches nothing. Add `--cache` to the commands it
  names.
- `floating-property` reports `void fc.assert(...)` over an asynchronous
  property: `void` does not wait for it. Put `await` in its place.
- `check` and `measure` exit 2 when `lefthook.yml` is not valid YAML, and
  `measure --top` accepts only a positive whole number.
- `obsolete-snapshots` now also counts obsolete snapshot files. Remove them with
  `vitest run -u`.

### Added

- Slow-test notice: a run ends by naming the test files that take 5 s or more,
  or hold one test of 2 s or more, with their share of the test time and where
  each one's goes: loading, hooks and its slowest test. It never fails the run.
  `affected` always prints it; any other Vitest run does with
  `'@syntopica/test-quality/slow-tests'` after `...configDefaults.reporters` in
  its configuration, which `codeality install` writes.
- `affected --staged` selects tests from the index against HEAD only, so a
  pre-commit run ignores unstaged and untracked changes. It reads the index the
  hook was given, also under `git commit --only`; combining it with `--base` is
  a usage error (exit 2).
- `node-rerun-failed`: with `--node-candidates`, the rerun under node left no
  report or ended with an unhandled error. The first used to look like no
  candidate could move, the second as if the files could.
- `node-candidates-unverified`: an observation naming the candidates
  `--environment node` cannot check, because their project's configuration sets
  the environment. They used to be reported as passing under node.

### Fixed

- `affected` works in a project reached through a symbolic link. Every changed
  file looked like it was outside the project, so no test was selected.
- `affected --base <ref>` reads the ref as a revision even when a folder has the
  same name. An unknown ref used to report no change with exit 0, and an
  existing branch used to be refused.
- `affected` runs the files a `map` entry names when a matching file was
  deleted, and leaves out mapped files that no longer exist.
- `affected` widens to the whole suite when a `package.json` changes more than
  its `exports`, or changes an existing `exports` entry. Only new entries keep
  the narrow run.
- With Vitest older than 5.1, `affected` runs the whole suite when a global
  setup file, a file imported by the setup or by the Vitest configuration, or a
  `__mocks__` file changes. These versions do not link such files to a test, so
  the change used to be reported as untested with exit 0.
- `affected` names the deleted modules of sibling packages, and no longer says
  that no module changed when one was deleted. It still does not run the whole
  suite for them.
- `affected` turns coverage off when it runs only the related tests, so
  whole-suite coverage thresholds no longer fail a correct change. A coverage
  flag after `--` keeps coverage as you set it.
- `check` and `measure` no longer hang when the Vitest configuration leaves a
  timer, a watcher or a socket open.
- `check` and `measure` load the Vitest configuration with `VITEST`, `TEST` and
  `NODE_ENV` set as the Vitest CLI sets them. A configuration such as
  `plugins: [!process.env.VITEST && reactRouter()]` no longer fails with
  `inventory-unavailable`.
- `measure` finishes where `ps` is missing or does not know its options, as in
  slim and Alpine images. It leaves out `memory-use` and `worker-processes`
  instead of exiting 3 without a report.
- `measure --coverage-overhead` recognises coverage that is enabled without a
  terminal reporter, such as `json`, `html` or `lcov` alone, and works when the
  Vitest arguments already hold `--coverage.enabled`,
  `--coverage.reportsDirectory` or `--coverage.thresholds.autoUpdate`.
- `measure --node-candidates` reports only candidates, not a file whose path
  merely starts like one, and no longer replaces the project's coverage report
  with the numbers of the rerun.
- `uncached-hook-lint` no longer reports ESLint or Prettier on only the hook's
  own files (`{staged_files}`, `{push_files}`, `{files}`), also through a
  package script, nor `npm run lint -- --cache`, nor a cached run over a quoted
  glob such as `"src/**/*.+(ts|tsx)"`.
- `check` no longer judges a hook command that runs in another package
  (`cd web`, lefthook `root:`, `--prefix`, `-C`, `--dir`, `--cwd`, `--filter`,
  `--workspace`) by the root's package scripts. The scripts of that other
  package are not read.
- Package scripts are followed when flags come between the package manager and
  the script name.
- `duplicate-file-run` no longer reports the browsers of one browser project,
  nor a file that one project both runs and type-checks.
- `node-project-dom-setup` no longer reads a browser project as node. It reads
  setup files with a parser: an import in a comment or a string is not an
  import, and a multi-line one is.
- The DOM environment candidates honour a `@jest-environment` docblock, as
  Vitest does. `measure --node-candidates` failed for a file that already ran in
  node.

## 0.9.0

### Action required

- `check` now fails with `floating-property` when a test runs an asynchronous
  fast-check property without waiting for it. Run it once after upgrading and
  put `await` before each `fc.assert` it names.

### Added

- `floating-property`: an `fc.assert` over `fc.asyncProperty`, or over
  `fc.property` with an `async` predicate (fast-check 5), that is neither
  awaited nor returned. The test passes before the property has run. A property
  kept in a variable first is not seen.

## 0.8.3

### Fixed

- `affected` and `measure` no longer hand `GIT_DIR`, `GIT_WORK_TREE` and
  `GIT_INDEX_FILE` to vitest. `git commit -- <path>` exports a temporary index
  to its hooks, so a test that creates a repository failed there, or wrote into
  the index of the running commit.

## 0.8.2

### Fixed

- The `inventory-unavailable` message names the resolved project directory.
  `codeality-test --project ~/app/. check` printed
  `vitest is not installed in /home/me/app/. or above it`; it now prints
  `/home/me/app`.

## 0.8.1

### Action required

- At a root with no vitest of its own, such as a monorepo whose suites live in
  `apps/*`, `check` now fails with `inventory-unavailable`. Run it per package
  with `codeality-test --project <dir> check`.

### Fixed

- `check` no longer audits a phantom suite at a root without vitest. pnpm's bin
  shim puts this package's own vitest on `NODE_PATH`, so the inventory loaded
  that copy with a default config and listed every test under the root as one
  unnamed `node` project. Without the shim it exited 3 with nothing on stdout.
  Both cases now report `inventory-unavailable`, naming `--project`.
- When the project's vitest fails to list the suite, `check` reports
  `inventory-unavailable` with vitest's error as evidence instead of exiting 3
  with an empty stdout, so `--json` always prints a report. Other commands stop
  with the same message as a configuration error.
- `measure` and `affected` resolve the project's vitest without `NODE_PATH` too.
- `node-project-dom-setup` evidence names an unnamed project `(root)`.

## 0.8.0

### Action required

- `check` can fail a suite that passed 0.7.0: run it once after upgrading. A
  `node-project-dom-setup` finding means a node project's setup file imports a
  DOM-only module; give that project a setup file without it.

### Added

- `check` reports `node-project-dom-setup`: a project running under `node` whose
  setup files import `@testing-library/*`, `jsdom` or `happy-dom`, which every
  file of the project then loads. The inventory now carries each project's
  resolved `setupFiles`. In one project, dropping
  `@testing-library/jest-dom/vitest` from the node project's setup took setup
  from 59-62% of that project's work to 26-28%.
- `measure` reports `setup-dominates`: setup files are 30% or more of the work
  and outweigh the tests.

## 0.7.0

- `affected` reads an `ignore` list from `codeality-test.json`: changed files
  matching its globs, such as task records under `todo/**`, are left out before
  widening or mapping. A deleted backlog file no longer runs the whole suite; a
  deleted module still does.
- Depends on `@babel/parser` and `@babel/types` 8.

## 0.6.2

- `affected` leaves out a `package.json` whose only change is its `exports` map:
  the modules it adds or moves are in the diff and traced through the graph. Any
  other manifest change still widens the run.

## 0.6.1

- `affected` no longer runs the whole suite for a deleted test file, which
  nothing imports, or for a module deleted in a sibling package, whose importers
  in the root changed with it and are traced. A deleted module of the root still
  widens the run.

## 0.6.0

- `affected` no longer runs the whole suite when a sibling package's manifest
  changes, such as `packages/core/package.json` beside `apps/web`: only files
  inside the root or above it (a workspace lockfile) widen the run. The
  sibling's modules are still traced through the import graph.
- `check` reports long literal sleep candidates, resolved coverage providers and
  reporters, and HTML coverage in hook-reached Vitest runs.
- `measure` reports actual retries, DOM environment candidates and long runs
  worth benchmarking in CI shards. Optional checks measure cold and warm lint
  and format times on explicit targets and run Vitest doctor on selected files.

## 0.5.1

- `measure --coverage-overhead` no longer reports a delta when the runs with and
  without coverage exited differently, such as a failed coverage threshold in
  one run only. It reports that the overhead was not measured, with both wall
  times and exit codes as evidence.

## 0.5.0

- `measure` fails on `obsolete-snapshots`: snapshots that no test asserts any
  more, read from vitest's summary, with the file and name of each.
- `measure` adds the `slowest-tests` observation, the `--top` slowest single
  tests from the JSON report.
- `measure --coverage-overhead` runs the suite a second time with coverage
  flipped and reports the wall time coverage adds. The rerun writes its report
  to a scratch directory and turns `thresholds.autoUpdate` off, so it never
  rewrites the project's config or coverage output.
- `check` adds the `hook-runs-coverage` observation: a git hook reaches a vitest
  script that collects coverage on every run.
- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

## 0.4.1

- `affected` run from a pre-commit hook in a linked git worktree no longer sees
  every file outside the project directory as deleted, which widened every run
  to the whole suite. git exports `GIT_DIR` to hooks without `GIT_WORK_TREE`;
  git now runs without them and finds the repository from the project directory.

## 0.4.0

- `affected` runs the inner loop: the tests that the files changed since
  `--base` reach, through `vitest related`. It runs the whole suite when a
  change can reach every test without an import, such as runner configuration,
  manifests, lockfiles, `.env*` files or a deleted module. `codeality-test.json`
  adds `widen` globs and `map` entries for dependencies no import expresses. It
  ends by saying the full gate has not run, and calls a change that no test
  reaches untested instead of passing it.

## 0.3.0

- `measure` reports three more observations, so two runs can be compared:
  `host-load` (the 1-minute load before and after the run, and the CPU count),
  `phase-shares` (every phase of vitest's `Duration` line, not only when the
  environment dominates) and `worker-processes` (the most processes seen under
  vitest in one sample, a floor on the real peak). They never fail the command.

## 0.2.0

### Minor Changes

- fix: `check` no longer fails on DOM-free files under jsdom/happy-dom. A source
  scan is a guess, so it is now the `dom-environment-candidates` observation;
  `dom-environment-unused` stays a failing finding only from
  `measure --node-candidates`, after a node run confirms the files pass.

- **Breaking:** the warning and info severities are gone. Every finding is an
  `error` and fails the command: `duplicate-file-run`, `dom-environment-unused`,
  `uncached-hook-lint` and `environment-dominates`, which warned before, now say
  so. The readings that asked for no change (`suite-run`, `slowest-files`,
  `memory-use`, `hook-runs-full-gate`), which were `info` findings, are now
  observations: printed first in the text output without a severity, and under a
  new `observations` key in `--json`, as `{ name, message, evidence }`. The JSON
  output moves to `schemaVersion: 2`. Exit codes do not change: a warning failed
  the command before and an info did not, which is what a finding and an
  observation do now.

## 0.1.2

- `duplicate-file-run` lists each file's projects in sorted order. Vitest
  reports projects in the order they finish collecting, so the evidence changed
  between runs and a baseline keyed on it could not match.

## 0.1.1

- `dom-environment-unused` counts a file once even when several projects run it:
  a doubled config reported "1034 of 1559 files" for a 1545-file suite.

## 0.1.0

- First release. `codeality-test check` reads the suite through the project's
  own vitest config without running it and the git hooks: files that run in more
  than one project (`duplicate-file-run`), files under jsdom/happy-dom that name
  no DOM API (`dom-environment-unused`), lint and format steps a hook reaches
  without a cache (`uncached-hook-lint`), and a hook that runs the static gate
  and the whole suite (`hook-runs-full-gate`, info).
- `codeality-test measure` runs the suite once with a JSON report and samples
  the memory of vitest and its workers: environment setup against test time
  (`environment-dominates`, vitest 4 seconds and vitest 5 shares), slowest
  files, peak and mean RSS. `--node-candidates` reruns the DOM-free candidates
  under `--environment node` and reports the ones that pass.
