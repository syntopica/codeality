# @syntopica/codeality

One CLI that checks the `@syntopica` code-quality baseline in a repository or a
whole workspace and says, per check, what is missing and how to fix it.
`install` then closes what a tool can close.

`doctor` reads files and asks registries for versions. It writes nothing and
executes no project code: ESLint configs are parsed, not loaded; hooks and
workflows are read, not run. One check, `workflow:zizmor`, runs an external tool
and only when `--only` names it.

`create-baseline` and `baseline-estate` (in `@syntopica/create-baseline`) run on
this package's engine and keep their flags and output.

## Usage

```bash
pnpm dlx @syntopica/codeality doctor                 # the repository you are in
pnpm dlx @syntopica/codeality doctor apps/web        # one project of it
pnpm dlx @syntopica/codeality doctor --workspace ~/p # every repository below a root
pnpm dlx @syntopica/codeality doctor --workspace ~/p --only workflow:zizmor
pnpm dlx @syntopica/codeality explain gate:knip      # what a check verifies
pnpm dlx @syntopica/codeality install                # plan the fixes (dry run)
pnpm dlx @syntopica/codeality ship                   # publish the pending commits
```

| Flag                             | Effect                                                                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `--workspace [root]`             | Every git repository below `root` (default `$HOME/p`), with a per-project verdict table at the end. |
| `--json`                         | One finding per line (JSON Lines) instead of the human report.                                      |
| `--offline`                      | No registry lookups: freshness falls back to the bundled catalog and is reported `unknown`.         |
| `--strict`                       | Warnings and `unknown` findings fail the run too.                                                   |
| `--only <ecosystem or check id>` | Run one ecosystem (`npm`, `python`, ...) or one check (`hooks`, `npm:libraries`, ...).              |

Exit codes: `0` nothing fails, `1` an open error (or, with `--strict`, a warning
or an unknown), `2` invalid invocation, `3` a repository could not be inspected.
A repository with no supported project exits `0` with a `projects:none` note.

## Install

`install` plans what closes `doctor`'s open findings and, with `--write`, does
it. Without `--write` it only prints the plan and changes nothing.

```bash
pnpm dlx @syntopica/codeality install                # print the plan
pnpm dlx @syntopica/codeality install --write        # apply it, then re-check
pnpm dlx @syntopica/codeality install --profile ts-package
```

A plan has five kinds of line: `create` (a file that does not exist), `edit` (a
key that does not exist), `run` (a package manager command), `conflict` and
`manual`.

- **Ownership.** install creates absent files, adds absent keys and raises the
  range of a baseline package. It never replaces a value the project wrote: that
  is a `conflict`, printed with the proposed value, and left alone.
- **Packages, locks and hooks** change only through the project's own package
  manager (`packageManager`, then the lockfile): `add`, `update`, `install` with
  `--ignore-scripts`, and `lefthook install`. Yarn Berry has no such flag, so
  its scripts are off through `YARN_ENABLE_SCRIPTS`. Two lockfiles and no
  `packageManager` is `manual`.
- **A project that never adopted the baseline** gets the catalog packages, the
  ESLint, Prettier, TypeScript and commitlint configs of its framework's
  template (with `server/tsconfig.json` for a Nuxt project that has `server/`),
  the scripts it lacks, the devDependencies those configs and scripts need, the
  gate wiring files and, at the repository root with no workflow yet, the CI
  workflow. Hooks and commitlint are set up at the repository root only. A
  framework without a template of its own asks for `--profile <template>`. The
  scripts, hooks and workflow are written for pnpm, so a project of npm, Yarn or
  Bun gets a `manual` line. With the `format:check` script comes a
  `.prettierignore` naming the lockfile, the build and coverage folders and the
  tadu backlog; an existing one only gets the lockfile. A project that tests
  with Vitest and has no `vitest.config.*`, `vite.config.*` or `jest.config.*`
  gets a `vitest.config.ts` whose coverage thresholds ratchet up from zero. It
  is not the template's config, which assumes the template's folders and starts
  at 80.
- **Workflows that exist**, in any repository: each action pinned to a tag moves
  to the commit that tag points at now, so the same code keeps running and the
  updater offers later releases, a workflow that only reads gets
  `permissions: contents: read`, and `.github/dependabot.yml` gets one grouped
  pull request a month. No other line changes. An action on a branch, a workflow
  that may write with its token and an existing Dependabot file are `manual`.
- **`--write`** refuses a dirty tree unless `--allow-dirty` is given, records
  every file it will touch in a journal under the git directory, writes
  atomically, and restores the journal if a command fails. The next `--write`
  after a killed run restores it too, unless one of its files was edited since:
  then it refuses. One `--write` runs at a time in a worktree; a second one
  refuses. It then plans again and prints what is left under `after install:`.

`--workspace`, `--json`, `--offline` and `--only` work as in `doctor`. Exit
codes: `0` nothing to do and nothing failing, `1` something is planned, in
conflict or left to a person, `2` invalid invocation, `3` the write was refused
or failed.

**Python, Dart, Go, Swift and Rust.** Their own `init` decides what to write:
install runs it with `--check --json`, also in a dry run, and applies the files
and merges it prints. It downloads `codeality-py`, `codeality_dart` and
`codeality-go` for the run. `codeality-swift` (0.2.0 or later) and
`cargo-baseline` (0.3.0 or later) have to be on `PATH`.

**`install --write` runs the repository's package manager.** Lifecycle scripts
are off, but the manager still loads the repository's own configuration
(`yarnPath`, `bunfig.toml`). Use `--write` on repositories you trust, and read
the dry run first. A dry run never starts the package manager.

**A repository with a pnpmfile is left to a person.** pnpm runs that code on
every command, and skipping it would produce a different lockfile than the
project's own installs. With a `.pnpmfile.cjs` or `.pnpmfile.mjs`, a `pnpmfile`
setting or a pnpm plugin in `configDependencies`, every line of the plan is
`manual` and `--write` changes nothing.

## Ship

`ship` publishes what is committed at `HEAD` to the default branch of `origin`.
Use it instead of `git push` where several people or agents share a clone, or
where each push deploys and the next one cancels it.

```json
"ship": "pnpm dlx \"@syntopica/codeality@>=0.4.0\" ship --live \"bash scripts/live-commit.sh\""
```

- **The range is deliberate.** `ship` exists from 0.4.0. Under
  `minimumReleaseAge`, a `pnpm dlx` without a range runs the newest release old
  enough, and one before 0.4.0 only prints its usage. With the range, pnpm stops
  and names `minimumReleaseAge`.
- **One push at a time.** Runs in the same clone (worktrees included) queue on a
  kernel lock. The first pushes everything committed so far in one push; the
  next finds its commits there and only confirms them. A killed run leaves no
  stale lock.
- **A clean checkout.** The push, and so the pre-push hook, runs in a worktree
  under `~/.cache/codeality/ship` with dependencies installed from the lockfile.
  Uncommitted edits do not reach it, and neither do ignored files such as
  `.env`. `ship` deletes it when the push ends, published or not. A checkout
  without the pre-push hook of the clone runs that of the clone, and a lefthook
  hook that finds no lefthook stops the push.
- **A dropped connection.** A server can close the connection while a long
  pre-push hook runs, and `git push` dies by SIGPIPE. When origin has not moved,
  `ship` pushes once more, which runs the hook again.
- **`--live <command>`** is a shell command, run at the repository root, that
  prints the commit production runs. `ship` then waits up to 4 minutes for the
  release before it, and up to 15 for its own. Without it, `ship` ends at the
  push. The command has to ask the running processes: a `current` link already
  points at the new release while the old process still serves. On a Linux host
  with one directory per release, copy
  [`running-commit.sh`](./src/ship/running-commit.sh). For an app that answers
  its commit over HTTP, see
  [Deploys](https://github.com/syntopica/codeality/blob/main/docs/standards/deploys.md).

It refuses a checkout that lacks commits of `origin`, and any branch but the
default one. The queue covers one clone: pushes from another machine do not wait
in it. It needs `lockf` (macOS, FreeBSD) or `flock` (Linux). Exit codes: `0`
published (and live), `1` not, `2` invalid invocation.
`CODEALITY_SHIP_PREVIOUS_WAIT`, `CODEALITY_SHIP_DEPLOY_WAIT` and
`CODEALITY_SHIP_POLL` set the waits, in seconds.

## What it checks

Projects are found by manifest (`package.json`, `pyproject.toml`,
`pubspec.yaml`, `go.mod`, `Cargo.toml`, `Package.swift` or
`codeality-swift.yaml`); directories git ignores are skipped.
`codeality explain <id>` prints any check's description.

- **npm**: today's `create-baseline --check` tests (among them `slow-tests`: the
  Vitest config names the slowest test files at the end of every run, which
  `install` adds), plus `npm:libraries` (declared range, lock, installed and
  registry versions), `npm:lockfile` (present, tracked, one manager, no
  specifier drift), `npm:overrides` (overrides the installed packages no longer
  need), `ci:trigger` and `ci:gates` (each gate reached by an automatic,
  enforcing CI step on the default branch of `origin`, traced through package
  scripts and the tasks `turbo`, `nx`, `npm --workspaces`, `yarn workspaces`,
  `run-s`, `run-p`, `npm-run-all` and `concurrently` name, and the steps of
  local composite actions), `eslint:presets` and `eslint:overrides` (read
  statically from `eslint.config.*`), `npm:config` (the Prettier, knip,
  dependency-cruiser, oxlint and commitlint configs build on the baseline's;
  jscpd is not looser; advisory waivers have not expired), `tsconfig:strictness`
  and `migration`. A `catalog:` specifier is judged by the range in
  `pnpm-workspace.yaml`, and fixed there.
- **python, dart, go, swift**: the `baseline-estate` checks, plus
  `tool:freshness` for the baseline tool each pins.
- **rust**: adoption (`baseline.toml`) and `tool:freshness` of the
  `cargo install` of cargo-baseline in CI.
- **python, dart, go, swift, rust**: `<ecosystem>:config`, which compares the
  project's Ruff, mypy, analyzer, golangci-lint, SwiftLint, clippy and Cargo
  lint settings with the ones the native tool ships.
- **repository**: `hooks` (pre-commit lints or formats, commit-msg runs
  commitlint, pre-push runs gitleaks on unpushed commits, from a lefthook
  script, which lefthook does not skip; read from the lefthook config and the
  local files it `extends`, or from the installed hook, through package scripts
  and lint-staged; a form that is not read is `unknown`, not an error), `ship`
  (a script runs `codeality ship`), `renovate` (a config, where there is one,
  waits before a fresh release), `backlog:formatters` (Prettier leaves a tadu
  backlog alone) and `instructions:commands` (`CLAUDE.md` and `AGENTS.md` name
  scripts that exist).
- **workflows**, in every repository that has any, adopted or not:
  `workflow:pins` (each action at a commit, those inside local composite actions
  too), `workflow:permissions` (a top-level block), `workflow:updater`
  (Renovate, or Dependabot with `github-actions`) and `workflow:pnpm-version`
  (`pnpm/action-setup` stops the job when its `version` differs from
  `packageManager`).
- **on demand**: `workflow:zizmor` counts the high-severity findings of
  [zizmor](https://docs.zizmor.sh) through `uvx`. A normal run skips it. The CI
  `install` writes runs zizmor with no severity filter, on purpose: a new
  repository starts clean, while an estate first has to reach zero at `high`.

A setting weaker than the baseline is an error. With a comment beside it saying
why, it is `info`. Where the file cannot hold a comment, waive the finding.

A finding is `open`, `waived`, `blocked` (a check it requires failed) or
`unknown` (it could not be decided: never a pass). A project is `fully wired`
only with no open error, warning or blocked finding and nothing unknown.

## Waivers

`baseline.exceptions.json` at the repository root waives a finding by id,
optionally for one project and one subject, with a reason and an optional
expiry:

```json
{
  "gate:test-audit": { "reason": "...", "expires": "2027-03-31" },
  "eslint:presets": [
    {
      "project": ".",
      "subject": "code-quality",
      "reason": "...",
      "expires": "2027-12-31"
    }
  ]
}
```

An expired waiver is a finding, and so is one that no longer matches anything. A
`ci-workflow` waiver (CI manual on purpose) also covers `ci:trigger`; with it,
`ci:gates` counts manual workflow steps and the lefthook pre-push commands.

## Workspace ignores

`codeality-workspace.json` at the workspace root lists repositories
`doctor --workspace` skips, each with a reason:

```json
{ "ignore": [{ "path": "archive/old-site", "reason": "read-only archive" }] }
```

## Migrations

A release whose CHANGELOG has an `### Action required` section ships a record in
its package's `migrations.json`. `doctor` evaluates every record up to the
installed version on each run, for the root and each workspace member that
declares the package, with a closed set of declarative predicates, so a
migration stays a finding until its result is visible in the repository (or a
waiver of `migration:<id>` confirms it was done by hand). Printing the release
notes does not close it. `release:check` fails when an `Action required` section
has no record.
