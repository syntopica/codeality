# @syntopica/test-quality

Test-suite cost audit for vitest projects: finds where a suite spends its time
and memory on work that is not testing. Each finding is a measurement or a
reading of the project's own config, with the evidence that makes it checkable.

Every finding is an error and fails the command; there is no warning level. What
asks for no change (timings, memory, what a hook runs) is printed as an
observation beside the findings and never fails anything.

Built from one suite's diagnosis (2026-10-04): building a jsdom window per file
was 61-72% of the work while two thirds of the files never touched it, a
`projects` split ran every file twice without failing, and the pre-push hook ran
ESLint and Prettier cold. Fixing those took the suite from 106-131 s to 72 s and
the pre-push hook from 417-547 s to 228 s.

## Install

```bash
pnpm add -D @syntopica/test-quality
```

`vitest` (3 or later) must be installed in the audited project; the tool loads
it from there.

## Usage

```bash
codeality-test affected [--base <ref> | --staged] [--plan] [-- <vitest args>]
codeality-test check [--json]
codeality-test measure [--json] [--node-candidates] [--coverage-overhead] [--lint-targets <paths>] [--format-targets <paths>] [--doctor-subset <files>] [--top <n>] [-- <vitest args>]
```

`--project <dir>` before the command runs against another directory.

To measure the cost of the same lint and format targets twice, use the installed
ESLint and Prettier in check mode. Each tool starts with an empty private
content cache and reuses it on the second run. The report includes exit codes
and host load for each run. These checks do not invoke package scripts or
overwrite the normal gate caches. Supply a single path or a quoted JSON array of
paths and globs.

```bash
codeality-test measure --lint-targets '["src","test"]' --format-targets .
codeality-test measure --doctor-subset '["test/a.test.ts","test/b.test.ts"]'
```

The optional doctor diagnostic checks whether the installed version advertises
the command and runs it against exact files in the inventory. It records
candidate timings and failures. To run it manually:

```bash
pnpm exec vitest doctor path/to/tests
```

`doctor` runs the tests repeatedly to compare worker pools, isolation and worker
counts, so keep it out of the normal CI gate. Record the host load and both
passing and failing candidates. Verify a proposed configuration on the full
suite with its coverage thresholds before adopting it; a subset that passes
without isolation cannot prove that unrelated tests do not leak state. For
Vitest 5, also inspect tests that change `process.env`: an open
[isolation issue](https://github.com/vitest-dev/vitest/issues/11423) reports
`test.env` values leaking between files with `isolate: false`.

`affected` is the inner loop: run it after a coherent batch of edits instead of
the whole suite, and keep the full gate for the end of the session, before a
push and in CI. It collects every file that differs from `--base` (default
`HEAD`): committed since, staged, unstaged and untracked. Then it runs
`vitest related --run` on the changed modules, or the whole suite when a change
can reach every test without an import: Vitest or Vite configuration and setup,
a `package.json`, a lockfile, a `tsconfig*.json`, a `.env*` file, or a deleted
module of the project. With Vitest older than 5.1, which does not trace them,
that includes a global setup file, what the setup and the configuration import,
and `__mocks__` files; the configuration is read, not executed. A deleted module
of a sibling package is named but does not widen the run. A `package.json` that
only gains `exports` entries does not widen the run. Coverage is off for a
related run, because the project's thresholds describe the whole suite; pass a
coverage flag after `--` to keep it. It ends by saying the full gate has not
run, and when no test reaches the changes it says they are untested instead of
reporting a pass. `--plan` prints the vitest command without running it.

When a selected file is slow, the run ends by naming it, the ten slowest first,
with where its time goes: loading its modules and environment, its hooks, and
its slowest test. A file counts as slow from 5 s, or from 2 s in one test. The
notice never fails the run, because a time depends on the machine's load. To
print it after every Vitest run, add the reporter to the configuration, which
`codeality install` does for you:

```ts
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    reporters: [
      ...configDefaults.reporters,
      '@syntopica/test-quality/slow-tests',
    ],
  },
})
```

Spread `configDefaults.reporters` rather than writing `'default'`: Vitest picks
a shorter report for an agent and adds the annotations of GitHub Actions, and a
fixed list loses both. Before Vitest 5 `configDefaults.reporters` is empty:
write `'default'` there, and `'github-actions'` for CI.

A `--reporter` flag replaces the configured list, so a command that passes one
has to name this reporter too.

In a pre-commit hook use `affected --staged`: it compares only the index with
HEAD, `package.json` content included, so unstaged and untracked changes neither
select nor widen the run. It follows the index git gives the hook, also under
`git commit --only`, and cannot be combined with `--base`. The selected tests
still run on the working tree, and `codeality-test.json` is read from it.

Dependencies no import expresses go in `codeality-test.json` at the project
root:

```json
{
  "ignore": [".tadu/**"],
  "widen": ["../../packages/db/migrations/**"],
  "map": [
    {
      "when": "app/api/**/route.ts",
      "to": ["test/tenantIsolationSuite.ts"]
    }
  ]
}
```

Any other key is a configuration error (exit 2). Use `ignore` for
project-relative paths outside the test graph, such as task records. Matching
additions, edits and deletions are excluded before widening or mapping.

A changed file matching a `widen` glob runs the whole suite (SQL, migrations,
fixtures read from disk). One matching a `map` entry's `when` hands the `to`
files to `vitest related` too, also when the changed file was deleted, so a
suite that discovers routes with a glob, or runs a CLI as a subprocess, still
runs when one of them changes. Globs are relative to the project root and also
match files and folders whose name starts with a dot.

`check` executes nothing. It asks the project's vitest which files it runs, in
which project and environment, and reads `package.json` with the lefthook config
or `.husky/`. The config is found under any name lefthook loads and merged with
the local files it `extends`; a remote config, a glob, a missing file, one
outside the project or a developer's `lefthook-local` is named in a
`lefthook-unread` observation:

| finding                  | meaning                                                                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `duplicate-file-run`     | a file two projects both run; with `extends: true` a project's `include` is added to the root's. The browsers of one browser project count as one, and so do the run and the type check of one project |
| `uncached-hook-lint`     | ESLint or Prettier reached from a git hook without `--cache`, unless it runs only on the hook's own files (`{staged_files}`, `{push_files}`, `{files}`)                                                |
| `node-project-dom-setup` | a node project's setup file imports a DOM-only module (`@testing-library/*`, `jsdom`, `happy-dom`)                                                                                                     |
| `floating-property`      | an async `fc.assert` that is neither awaited nor returned, also behind `void`: the test ends before the property runs                                                                                  |
| `inventory-unavailable`  | vitest could not list the suite: not installed at the root (pass `--project <dir>`), or it failed                                                                                                      |

| observation                  | meaning                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `dom-environment-candidates` | files under jsdom/happy-dom whose source names no DOM API: guesses for node                      |
| `real-sleep-candidates`      | literal delays above one second in sleep and timer calls; skips files that configure fake timers |
| `coverage-config`            | resolved coverage provider and configured reporters for projects with test files                 |
| `hook-html-coverage`         | a Git hook reaches a Vitest run that produces HTML coverage                                      |
| `hook-runs-full-gate`        | a hook reaches the static gate and the whole suite                                               |
| `hook-runs-coverage`         | a hook reaches a vitest script that collects coverage on every run                               |

`measure` runs the suite once, with vitest's JSON reporter beside the default
one, sampling the resident memory of vitest and every worker once a second
(`memory-use` and `worker-processes` are left out where `ps` is missing or is
the BusyBox one):

| finding                  | meaning                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `environment-dominates`  | environment setup is over 40% of the work and outweighs the tests                                                                 |
| `setup-dominates`        | setup files are over 30% of the work and outweigh the tests                                                                       |
| `dom-environment-unused` | with `--node-candidates`: candidates whose every test passes under `--environment node`                                           |
| `obsolete-snapshots`     | the summary reports snapshots or snapshot files no test asserts any more                                                          |
| `suite-failed`           | vitest exited with an error: a failed test, a file that did not load, a missed coverage threshold                                 |
| `node-rerun-failed`      | with `--node-candidates`: the rerun under node left no report or ended with an unhandled error, so no candidate counts as checked |

| observation                                  | meaning                                                                                                                                |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `retried-tests`                              | tests that used retries, including their final status and number of retries                                                            |
| `ci-sharding-candidate`                      | a successful multi-file run over five minutes, with no shard argument in the run or a Vitest package script                            |
| `eslint-cache-times`, `prettier-cache-times` | optional cold and warm timings for the selected targets                                                                                |
| `vitest-doctor`                              | optional diagnostic on selected files with candidate outcomes                                                                          |
| `dom-environment-candidates`                 | source candidates across the project's inventory                                                                                       |
| `suite-run`                                  | vitest's exit code and the run's wall time                                                                                             |
| `node-candidates-unverified`                 | with `--node-candidates`: candidates `--environment node` cannot check, because their project's own configuration sets the environment |
| `host-load`                                  | the 1-minute load before and after the run, and the CPU count                                                                          |
| `phase-shares`                               | each phase's share of summed worker time, from vitest's `Duration` line                                                                |
| `slowest-files`                              | the `--top` slowest files (default 10)                                                                                                 |
| `slowest-tests`                              | the `--top` slowest single tests (default 10), from the JSON report                                                                    |
| `coverage-overhead`                          | with `--coverage-overhead`: a second run with coverage flipped, and the wall-time difference                                           |
| `memory-use`                                 | peak and mean RSS of the run                                                                                                           |
| `worker-processes`                           | the most processes seen under vitest in one sample: a floor on the real peak                                                           |

Compare two `measure` runs only when their `host-load` lines are close: on a
machine shared with other jobs, a slower run can be the neighbours' fault.

The candidate list is deliberately broad on the DOM side: a file that names
`window`, `render`, `@testing-library/...` and the like is never proposed, and
the node rerun decides for the rest. Move the files that pass to a node project
and give the few that need a window a `// @vitest-environment jsdom` docblock.

`node-project-dom-setup` counts only imports that load with the setup file: a
type-only import, a dynamic `import()` and a `vi.mock` factory load nothing
until used. Give the node project a setup file of its own without them; a node
file that opts into jsdom with a docblock and uses the matchers belongs in the
DOM project. A suite with one node project whose DOM files all opt in by
docblock (the nuxt-app template) can keep one setup file instead: setup runs
inside each file's environment, so
`if (typeof document !== 'undefined') await import('@testing-library/jest-dom/vitest')`
loads the matchers only where a DOM exists.

`uncached-hook-lint` follows a hook command into package scripts, through
`pnpm`, `npm`, `yarn`, `bun` and `npx`, lefthook's `jobs` and `commands`, nested
groups, the shell script files of `scripts:` and `script:` entries
(`.lefthook/<hook>/`, or `source_dir`) and `.husky/` files. Each script is read
with the arguments of its call, and with the `pre` and `post` scripts around it.
A command that runs in another package (`cd web`, lefthook `root:`, `--prefix`,
`--filter`) is not judged by the root's scripts, and that package's own scripts
are not read. `--cache-location` alone is not a cache: ESLint and Prettier read
it only with `--cache`.

Hosted CI is not flagged for running ESLint cold: a cache can hold typed-rule
results that a change elsewhere made stale, so a cold run there is the backstop
for the cached local gate.

## Exit codes

`0` no findings, `1` findings (observations never count), `2` invalid usage or
configuration (including a project vitest cannot list, a lefthook config that
does not parse and a `--top` that is not a positive whole number), `3` anything
else.

`measure` fails with `suite-failed` when the suite it ran fails.

## JSON

`--json` prints
`{ "schemaVersion": 2, "findings": [...], "observations": [...] }`. A finding is
`{ rule, severity: "error", message, evidence }`; an observation is
`{ name, message, evidence }` and has no severity.
