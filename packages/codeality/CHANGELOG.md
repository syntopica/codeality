# @syntopica/codeality

## Unreleased

- `install` points to the release binaries of codeality-swift when it is missing
  or too old. It said to build it from source.
- `install` gives a Nuxt project with a `server/` folder the
  `server/tsconfig.json` of the template, so ESLint reads the server files.
- `install` writes a `vitest.config.ts` with ratcheting coverage thresholds in a
  Vitest project that has no test-runner config, where it printed a manual line.
  A config above a nested project counts, and the slow-tests reporter is named
  only from Vitest 5: before it, naming one reporter hides the others.
- An `install` dry run beside a running `install --write` says so. It reported
  an interrupted write.
- `create-baseline --write` reads a `package.json` saved with a byte order mark.
  It stopped on a JSON syntax error.
- `install` adds `pnpm-lock.yaml` to `.prettierignore` along with the
  `format:check` script, which failed on the lockfile.
- `create-baseline --write` and `--fix` exit 2 and change nothing in an npm,
  Yarn or Bun project. They wrote scripts and a CI workflow that call pnpm.
- `install` allows the `lefthook` install script of a pnpm workspace member in
  the `pnpm-workspace.yaml` of the workspace. It wrote one in the member, which
  made the member a workspace of its own.
- `doctor` checks the codeality-swift ref of every checkout in the CI workflow,
  not only the first.
- `doctor` reads the codeality-swift version of a CI job that downloads the
  release binary, as `codeality-swift init --ci` writes it from 0.3.0. An old
  one went unnoticed.
- A Nuxt 4 solution `tsconfig.json`, whose references all point into `.nuxt/`,
  counts as generated: no `@syntopica/tsconfig` is asked for, and its projects
  are not asked to extend a preset. A commented tsconfig is read, and a `../`
  path in `extends` no longer counts as generated.
- `doctor` and `install` given a missing path say it does not exist, not that it
  is outside a git repository.
- `doctor` reads a `.cts` module that an ESLint config spreads.
- `lint-flag` treats a `lint` script that delegates with `npm --workspaces` or
  `yarn workspaces` as delegated, not as missing `--max-warnings 0`.
- `lint-flag` reads `--max-warnings` on each ESLint command of a chained `lint`
  script; the flag of another tool no longer counts for ESLint.
- The Flutter template imports `package:material_ui` instead of
  `package:flutter/material.dart`, which Flutter 3.50 deprecates and the gate
  reported. It now asks for Flutter 3.47 or newer. In an existing app, add
  `material_ui` and change the imports.
- The Tauri template runs `cargo test` and `cargo deny` in CI. Its `deny.toml`
  allows MPL-2.0 for the five crates Tauri pulls in under it, and its crate is
  `publish = false`: `cargo deny check` failed on a fresh copy without both.
- A production build of the Next.js template warns when the site address is the
  example one, which `robots.txt` and `sitemap.xml` would publish. In an
  existing copy, copy the warning at the end of the template's `next.config.ts`.
- The templates with `globals: true` type the Vitest globals, so a test that
  uses `test` or `expect` without an import passes `tsc`. In an existing copy,
  add `vitest-globals.d.ts` with `/// <reference types="vitest/globals" />` to
  `src/` (Nuxt: `app/` and `server/`).
- The Nuxt template type-checks `test/`, which no program read. In an existing
  copy, set `nitro.typescript.tsConfig.include` in `nuxt.config.ts` to
  `['../test/*.ts', '../test/server/**/*.ts']`.
- `doctor` looks for the `-2` job that `codeality-dart init` writes when two
  project paths ask for one job id. It accepted the other project's job. The
  same holds for `codeality-go init`, and a Swift project below the repository
  root is asked for the job `codeality-swift init` names after its path, not for
  one called `swift`.
- `eslint:overrides` reads a preset passed through `.map()` whose callback
  returns an object literal, the form of the Next.js template.
- The peer report lists `eslint-plugin-regexp` for the `base` ESLint subpath.
- `create-baseline --hard` accepts `eslint.config.mts` and `.cts`, and `doctor`
  reads a `.cts` config.
- `create-baseline` exits 2 on an argument it does not know. It dropped it and
  ran `--soft`, which exits 0, so `--chek` passed a CI step.
- `baseline-estate` exits 2 when the directory it is given does not exist. It
  reported no consumers and exited 0.
- The `ship` script `install` writes asks for `@syntopica/codeality@>=0.4.0`.
  Inside a `minimumReleaseAge` window, pnpm now stops and names the setting; it
  ran a release without `ship` that only printed its usage. Change an existing
  script to the same form.
- `ship` pushes once more when the push dies by SIGPIPE and origin has not
  moved: a server drops a connection left idle behind a long pre-push gate.
- The `deps:graph` script names the source folders the project has, by its
  framework (`app server` for Nuxt, `app src` for Next.js). It was always
  `depcruise src`, which failed without `src/` and skipped `app/` beside it.
- `install` adds `type-coverage` with the type generation its framework needs
  (`next typegen`, `astro sync`), and leaves `next typegen` out below Next.js
  15.5, which has no such command.
- `exceptions:unused` no longer calls a waiver unused when the check that emits
  its finding was blocked or could not tell.
- The generated CI workflow names the default branch of `origin` instead of
  `main` (`master` when `origin` records none and that is checked out), and
  `ci:trigger`, `ci:gates` and `ci:gate-called` no longer count a workflow whose
  branch filters leave that branch out, or whose push runs for tags only.
- A version written as `catalog:` or `catalog:<name>` is judged by the range its
  pnpm catalog holds; it used to pass unread. The finding points at
  `pnpm-workspace.yaml`, and `install` and `--fix` edit the catalog there.
- `install` runs a Yarn 1 project with Yarn 1 commands: `yarn upgrade` instead
  of `yarn up`, `-W` when adding at a workspace root, and `--ignore-scripts`,
  because Yarn 1 ignores `YARN_ENABLE_SCRIPTS` and ran dependency scripts.
- `install` no longer adopts an npm, Yarn or Bun project with pnpm scripts, git
  hooks and CI: adoption, the CI workflow and a `lefthook.yml` are manual lines
  with the reason. A gate added to such a project's scripts is written with its
  own manager (`npm run test:audit`).
- `install` indents a new `allowBuilds` entry like the ones in the file. A
  four-space block used to become invalid YAML and the install was rolled back.
- `install` no longer creates a `pnpm-workspace.yaml` in a project that declares
  a pnpm older than 10.26, which does not read `allowBuilds` and may fail on a
  file without `packages`. On pnpm 10 it prints the line to add by hand.
- `install` given several paths of one repository plans it once. The second pass
  used to refuse the changes the first one had made.
- `install --only` with a name that is no check or ecosystem exits 2, as in
  `doctor`. It used to print "nothing to do" and exit 0.
- The `--max-warnings 0` and `--coverage` fixes go to the ESLint and test runner
  command of a chained script, not to its last command. When no single command
  runs the tool, or a script runner would keep the flag, the finding is left to
  a person.
- A failed `install --write` in a uv or Dart workspace member now restores the
  lock at the workspace root, and uncommitted changes in it refuse the run.
- `install --write` refuses while another one is running in the same worktree.
  The second run used to take the first one's journal for a killed run and undo
  its work.
- New projects get the pre-push secret scan as a lefthook script, and `doctor`
  and `ci:gates` read the script files a lefthook hook runs. The scan also
  covers commits that only a tag reaches.
- `doctor` reports a script that `lefthook.yml` declares and the repository does
  not have (`hooks <hook>:script`): lefthook fails the hook on it. `install`
  writes the secret scan script again when only its entry was committed.

### Action required

- `doctor` warns (`hooks pre-push:skippable`) when gitleaks runs on pre-push
  from `commands:` or `jobs[].run`: lefthook skips those on a push that only
  deletes, renames or moves files, so that push went out unscanned. Run
  `codeality install --write` and commit `.lefthook/pre-push/secrets.sh` with
  `lefthook.yml`. A pre-push hook of your own is left as it is: move every scan
  of the pushed commits to `scripts:` by hand.

- `doctor` no longer reports the `example/` of a Dart package, which depends on
  it by path, as a project that has not adopted the baseline.
- `npm:overrides` no longer calls an override redundant when it caps the
  version, such as `h3: ^1.15.11` over a package that asks for `>=1.0.0`.
- `doctor` notes `projects:none` when it finds no supported project, instead of
  printing the same output as a repository that passes.
- `codeality explain` accepts every id `doctor` prints, such as `py-lock`,
  `go-pin-outdated`, `migration:<id>` and `exceptions:unused`.
- `doctor` and `install` accept the path of a file and use the folder that holds
  it, instead of saying it is outside a git repository.
- The type-check gate compares referenced tsconfig projects with the script as
  whole paths, so `apps/x/tsconfig.app.json` no longer counts for the root
  `tsconfig.app.json`. A repository may get a new finding.
- `doctor` no longer calls a waiver unused when its check did not run, or when
  the run was narrowed to a path the waiver reaches past.
- `python:config` reads mypy, pytest and coverage settings from `setup.cfg`, and
  pytest and coverage settings from `tox.ini`.
- The `lint` and `format:check` scripts of the templates keep a cache under
  `node_modules/.cache`, so a project that runs the gate from a git hook passes
  `codeality-test check` (`uncached-hook-lint`).

- The `lint` scripts of the templates cover the whole project (`eslint .`), as
  the pre-commit hook does. They named `src`, or `app` and `src`, so an error in
  another folder passed `check:ci` and appeared at commit time. `tauri-app`
  leaves out what Cargo and Tauri generate under `src-tauri`.

- The `tsconfig.json` of `ts-package` maps `@/*` to `./src/*`, as the other
  templates and the engineering guide do.

- The `nuxt-app` lint accepts what Nuxt names by convention: layouts,
  `app/error.vue`, helpers in `app/utils` and a middleware that returns
  `navigateTo()` without being `async`.

### Action required

- A project made from the templates with the native compiler moves
  `@typescript/native` to `npm:typescript@^7.1.2`. 7.0 reuses the incremental
  results of the previous options after a tsconfig change.
- A Next.js or Astro project made from the templates checks types before they
  exist on a clean checkout. Put `next typegen &&` in front of `type-check`,
  `lint` and `type-coverage`, or `astro sync &&` in front of `lint` and
  `type-coverage`. `next typegen` needs Next.js 15.5 or newer.

- A Nuxt project made from `nuxt-app` never type-checks server middleware,
  plugins or tasks. Add `server/tsconfig.json` that extends
  `../.nuxt/tsconfig.server.json`, and end `type-check` with
  `&& vue-tsc --noEmit -p .nuxt/tsconfig.server.json`.

- A Next.js project whose `eslint.architecture.ts` came from `install` or the
  template has every shared import boundary switched off. Copy the new file of
  `nextjs-app` over it and fix what `boundaries/dependencies` then reports.

- `doctor` and `install` find a tadu backlog in `.tadu/` as well as `todo/`.
  `backlog:formatters` asks for the folder in use in `.prettierignore`, and the
  generated hooks and CI workflow treat both as backlog.
- The generated `backlog` CI job installs tadu from a pinned commit: release
  0.2.0 does not see a backlog in `.tadu/`.
- The gate checks follow more task-runner forms: `turbo lint test`, `turbo run`
  with flags, `nx run-many`, `npm --workspaces`, `yarn workspaces`, `run-s`,
  `run-p`, `npm-run-all` and `concurrently`. A task run straight from CI reaches
  the scripts of the workspace members that define it.
- `ci:gates` counts the `run:` steps of the local composite actions a job uses.
- `ci:gates` reads `${{ matrix.<name> }}` in a `run:` step as each literal value
  of the job's matrix.
- The gate checks skip package manager flags before a script name, so
  `pnpm -s run check:ci`, `pnpm --silent check:ci` and
  `npm run --if-present lint` reach the script.
- `workflow:pins` reads composite actions too: the ones under `.github/actions`
  and the local ones a workflow uses. A repository may get a new finding.
- `ci:gate-called` follows a chain of reusable workflows to `codeality.yml`.
- `instructions:commands` no longer reads the file in `bun run index.ts` as a
  missing script.
- The Dart, Go and Swift checks find a job in `codeality.yml` whatever its
  indentation or trailing comment.
- `doctor` reads JSON and config files saved with a UTF-8 byte order mark, so a
  repository with such a `package.json` is no longer reported as not adopted,
  and `install` edits it and keeps the mark.
- `install` upgrades a quoted or ranged
  `dart pub global activate codeality_dart` and no longer turns a pin of
  `v0.1.10` into `v0.1.100`.
- `go:config` judges the file golangci-lint reads when a module has several:
  `.golangci.json`, then `.toml`, `.yaml` and `.yml`.
- `rust:config` no longer reports a missing file that cargo reads from a parent
  folder of the repository or from `.config/deny.toml`.
- `rust:config` expands every Cargo member glob, such as `crates/foo-*` and
  `crates/**`, so members that skip the lint table are reported. `exclude`
  covers what is below a path. A repository may get a new finding.
- The Go pin checks read the `codeality-go` version from the job of each module,
  not from the first install line of `codeality.yml`.
- A `cargo install` of cargo-baseline is read when it spans several lines and
  when it writes `--tag=` or `--rev=`.
- `rust:config` compares the thresholds of the clippy config in use,
  `.clippy.toml` or a parent folder's included. A repository may get a new
  finding.
- The Dart checks name the CI job of a folder with a dot, a space or another
  symbol the way `codeality-dart init` does.
- The Dart pin checks read a quoted, commented or ranged version constraint as
  its version (the lower bound of a range) instead of reporting a source pin.
- The Swift pin checks read `ref` and `repository` from the same checkout step,
  in either order.

## 0.6.0

- `doctor` reports a Vitest config that does not name the slow tests
  (`slow-tests`), and `install` adds the reporter of `@syntopica/test-quality`
  0.10.0 to it. In a monorepo whose root starts no tests, each member's config
  is asked. A project on an older range is not.
- A Next.js app with a Tauri window is detected as Next.js, so `doctor` no
  longer asks it for the `vite-react` ESLint preset.
- `doctor` no longer counts a CI command that cannot stop the build: a line
  ending in `|| true` in the middle of a step, a job or step with `if: false`, a
  comment or the text `echo` prints. A repository that relied on one gets a new
  `ci:gates` finding.
- The CI workflow checks of the npm and Python adopters accept every form of
  `on` GitHub does (`on: push`, `on: [push]`) and the merge queue.
- `install --write` no longer overwrites work done after a run that was killed.
  It undoes that run only while its files still hold what it wrote; otherwise it
  refuses and names the files and the journal. A dry run says that a journal was
  left.
- `ship` no longer pushes without the pre-push gate. When its checkout has no
  hook (a Husky `prepare` that skips CI), it runs the hook of the clone, and a
  lefthook hook that finds no lefthook refuses the push.
- `ship` removes only the record of its own worktree. It ran
  `git worktree prune`, which also dropped worktrees on a disk that was not
  mounted.
- `migration` reports every undone migration up to the installed version. The
  stamp `baseline-changes` writes when it prints the notes no longer hides them,
  and a package that only a workspace member declares is covered. What the
  pre-push hook runs counts as done, like what CI runs.
- `doctor` follows `pnpm run "/^gate:/"`, which runs every script whose name
  matches, so a gate reached that way is no longer reported as never invoked.
- Workspace members are found the way pnpm lists them: `**`, partial names such
  as `app-*`, and `!` patterns are honoured, and a folder without a
  `package.json` is not a member.
- Every config name lefthook loads is read (`lefthook`, `.lefthook` and
  `.config/lefthook`, as yml, yaml, json, jsonc or toml), and `install` no
  longer writes a `lefthook.yml` that would take the place of one of them.
- `version:<package>` judges registry ranges only. A git, file or URL source, an
  alias of a fork, and a union or hyphen range that admits the current version
  are left alone; `install` used to replace them.
- A tool pinned to a release newer than this CLI knows (`codeality-py`,
  `codeality_dart`, `codeality_lints`, `codeality-go`, `codeality-swift`) is no
  longer reported, and `install` never plans a lower version.
- A member of a uv workspace is checked against the `uv.lock` of the workspace
  root.
- `install` writes the Tailwind layer of an adopted ESLint config only when a
  stylesheet of the project imports `tailwindcss`, and points it at that file.
  ESLint stopped on the missing `src/styles.css` before.
- The adopted `lint` script names only folders the project has, or `.`.
- The conformance checks read a `tsconfig.json` whose globs or aliases look like
  comments (`"@/*"`, `"src/**/*.ts"`). It counted as unreadable and its checks
  were skipped.
- The `lefthook.yml` that `install` writes sets
  `pnpm_config_verify_deps_before_run: 'false'` on every pnpm command, so a
  commit cannot start an install, and lets a commit of only ignored files pass
  oxlint.
- The `.oxlintrc.json` that `install` writes lints source folders called
  `reports`, `out`, `build` or `coverage`.
- `install` and `create-baseline --write` keep the git hooks a repository
  already has. With a hook lefthook did not write, `core.hooksPath` set, the
  pre-commit framework, Husky or simple-git-hooks, no lefthook is added and a
  manual line says what to add by hand. lefthook used to rename the hook to
  `<name>.old`, or fail and roll the whole adoption back.
- `hooks` reads Husky 9 hooks from `.husky`, the commands of lint-staged and the
  local files a lefthook config `extends`. What it does not read (lefthook
  `scripts`, a remote config, the pre-commit framework) is reported as `unknown`
  instead of as a missing tool.
- `hooks` warns when the cargo-baseline installed on this machine is older than
  the commands the hooks run, with the install command.

## 0.5.0

- `doctor` audits the GitHub workflows of every repository, adopted or not:
  actions pinned to a tag (`workflow:pins`), no top-level `permissions` or one
  that lets every job write (`workflow:permissions`), pinned actions that
  nothing updates (`workflow:updater`) and a `pnpm/action-setup` `version` that
  differs from `packageManager` (`workflow:pnpm-version`), which stops the job.
  The pins are now a finding of the repository, not of a project:
  `--only npm:action-pins` becomes `--only workflow:pins`, and
  `action-pin:<ref>` waivers still apply.
- `install` closes them. It pins each action to the commit its tag points at
  now, limits the token of a workflow that only reads and adds a monthly grouped
  `.github/dependabot.yml`, also beside a CI workflow it creates.
- `doctor --workspace --only workflow:zizmor` lists the high-severity zizmor
  findings of every repository and fails while one remains.
- `npm:overrides` lists the overrides in `pnpm-workspace.yaml` that no longer
  change anything, because every parent already admits the patched version. It
  is information, not a failure.
- `src/ship/running-commit.sh`, to copy into a project, prints the commit its
  running processes were started from, for `ship --live`. It fails while a
  process of an older release is alive, which a `current` link does not show.
- The CI workflow uses setup-node v7.2.0, actionlint v2.3.0 and zizmor-action
  v0.9.2.

## 0.4.4

- Renovate is optional. `doctor` no longer reports a repository without a
  Renovate config, `install` no longer writes `renovate.json`, and
  `create-baseline --hard` no longer requires it. A config that exists is still
  checked for `minimumReleaseAge` and for turned-off baseline packages. Where
  the Renovate app is not installed, the file does nothing and can be deleted.

## 0.4.3

- `codeality ship` deletes its clean checkout when the push ends, published or
  not. It used to keep one per repository with its install and build output: 57
  of them took 61 GiB in a day. Checkouts left by 0.4.0 to 0.4.2 go away the
  next time their repository publishes, or with `git worktree remove`.

## 0.4.2

- `install` pins `cargo-baseline` 0.4.0. It adds `cargo baseline test`, which
  runs several Rust test binaries at once, and reports a compiled-in SQLite that
  keeps its memory statistics on.

## 0.4.1

- `codeality ship` runs the pre-push hook without the `GIT_DIR` git sets when a
  push leaves from a linked worktree. A test suite that ran `git init --bare` in
  a temporary directory set `core.bare = true` in the project's own repository,
  and its checkout stopped working. Repair one with
  `git config --file .git/config core.bare false`.
- `doctor` reads the workflows of a nested npm project at the repository root,
  the only place GitHub runs them from. It reported `ci-workflow` for every
  project below the root. The root's secret scan also counts for them.

## 0.4.0

- `codeality ship` publishes every pending commit in one push, one process at a
  time per clone. A second one waits, finds its commits published and only
  confirms them, instead of cancelling the first one's deploy. The pre-push hook
  runs in a clean checkout under `~/.cache/codeality/ship`, whose install leaves
  the repository's shared git hooks alone. With `--live "<command>"` it waits
  until production runs the commit.
- `doctor` warns (`ship`) when a repository with an `origin` has no script that
  runs `codeality ship`; `install` adds it. Waive `ship` where nobody pushes to
  the default branch.
- `hooks` warns when the pre-push hook has gitleaks read the whole history on
  every push. `install` replaces the line earlier versions wrote with one that
  scans the commits `origin` does not have yet, and new `lefthook.yml` files get
  that one.

## 0.3.9

- `install` plans the `test:audit` script in the run that adds
  `@syntopica/test-quality`, and shows the `check:ci` that would call it as a
  conflict. Declaring the package makes the audit gate required, which came up
  only on the next run.
- `npm:config` warns when `@syntopica/test-quality` is declared and nothing runs
  its audit. `ci:gates` reports it too, but not while no workflow runs
  automatically.
- The CI workflow written for a repository with a tadu backlog gives each push
  to main its own run. A push that touched only the backlog cancelled the run of
  the code before it and ended green with every gate skipped. In an existing
  workflow, change the concurrency group by hand to
  `${{ github.workflow }}-${{ github.event_name == 'push' && github.sha || github.ref }}`.
- The oxlint config `install` creates accepts `_` names and omitted rest
  siblings, as the ESLint baseline does.

## 0.3.8

- `install --write` tells pnpm to load no pnpmfile, so a setting the plan does
  not recognise (`lockfileDir`, for one) cannot run the repository's code.
- `globalPnpmfile` and the quoted or global form in `.npmrc` count as a pnpmfile
  too.

## 0.3.7

- `install` writes nothing in a repository where pnpm loads a pnpmfile
  (`.pnpmfile.cjs`, `.pnpmfile.mjs`, the `pnpmfile` setting or a pnpm plugin in
  `configDependencies`): the whole plan is `manual`. `--ignore-scripts` does not
  stop that code, and skipping it would change the lockfile.

## 0.3.6

- With no automatic CI waived, the gate checks follow the shell script a
  pre-push hook runs. A hook such as `bash scripts/pre-push-gate.sh` used to
  report every gate as never invoked.
- `py-quality-group` reads the group as TOML. An extra such as `tadu[github]`
  listed before codeality-py made it look undeclared.

## 0.3.5

- `install` adds the packages a config it creates imports when the project
  itself does not declare them. In a monorepo whose member declared
  `@syntopica/prettier-config`, the root got a Prettier config that did not
  load.

## 0.3.4

- `install` allows lefthook's install script in pnpm-workspace.yaml when it adds
  lefthook. Without it pnpm 11 and later fail the next clean install, usually in
  CI, with `ERR_PNPM_IGNORED_BUILDS`.
- The coverage checks read the flags of `node --test`, which has no config file
  and no `--coverage`, and leave `pnpm --dir <path> test` to that project.
- `py-lock` is a warning when uv.lock pins an older release of codeality-py, as
  for npm packages. No uv.lock, or one without the tool, stays an error.

## 0.3.3

- `install` adds a key to a JSON file without laying out the key before it
  again. Adding `minimumReleaseAge` to a formatted renovate.json used to fail
  `prettier --check`.
- `eslint:presets` asks for the accessibility preset only in a project that has
  JSX files, so not in a Next.js service of route handlers.
- `coverage-run` accepts a `test` script without `--coverage` when CI runs
  another script that measures it.
- The CI and script checks of a monorepo root follow `pnpm -r run <script>` and
  `pnpm --filter <members> <script>` into the members. A gate counts when every
  member that has the script reaches it.

## 0.3.2

- `install` adds the commit-msg and pre-push hooks that an existing lefthook.yml
  does not have. It used to add commitlint and leave it unused, which fails
  knip.
- `npm:libraries` compares with the newest release the project's
  `minimumReleaseAge` lets in (24 hours unless pnpm-workspace.yaml says
  otherwise). `install` no longer plans an update that pnpm refuses.
- `eslint:overrides` accepts the reason written at the top of the config object
  or above its `rules`, not only above the entry or the object.
- The CI checks follow `pnpm --dir <path>` and a checkout into a subdirectory.
- `install` adds `minimumReleaseAge` to a renovate.json that sets none.
- A package.json that only sets the module type (`{ "type": "module" }`) is no
  longer taken for an npm project.
- `hooks` asks for commitlint only in a repository with a `package.json`.
- The scaffolded CI workflow names the exact release of each pinned action, so
  zizmor does not fail when the major tag moves.

## 0.3.1

- `install` creates its temporary files with an unpredictable name and never
  through a link, so a repository cannot point them outside itself.

## 0.3.0

- `doctor` reads the configuration behind each gate, not only whether the gate
  runs. New checks: `npm:config`, `tsconfig:strictness`, `python:config`,
  `dart:config`, `go:config`, `rust:config` and `swift:config`. Each compares
  the project's file with the one the baseline ships. A weaker setting is an
  error, or `info` when a comment beside it says why; a stricter one is never
  reported.
- New repository checks, all warnings: `renovate`, `backlog:formatters` and
  `instructions:commands`.
- `install` works in Python, Dart, Go, Swift and Rust projects. It asks the
  ecosystem's own `init --check --json` for the plan, then writes it with the
  rest: adoption, a missing configuration file, a missing CI job. It also moves
  an outdated tool pin, in the lock or in the workflow. The Python, Dart and Go
  tools are downloaded for the run; `codeality-swift` 0.2.0 and `cargo-baseline`
  0.3.0 have to be on `PATH`. With `--offline` the downloaded ones are left to a
  person.
- New check `ci:gate-called`: the reusable `codeality.yml` that the Dart, Go and
  Swift tools write is called by a workflow that runs on push or pull_request.
- `install` creates a missing Prettier, knip, dependency-cruiser, oxlint,
  commitlint or Renovate config.
- Adopting a project that does not have `@syntopica/quality-config` yet works.
  In 0.2.0 the published package stopped with
  `Cannot find module '@syntopica/quality-config/oxlint'`.
- Every `codeality_dart` activation of a workflow is checked, not only the
  first.
- Adopting a project also adds the devDependencies that the configs and scripts
  `install` creates need and the project lacks (ESLint and its plugins,
  Prettier, TypeScript, Vitest), at the template's range, so those scripts run
  right after `install --write`.
- Adoption installs the hooks it wires and, where the tests run on Vitest or
  Jest, adds `@syntopica/test-quality` with a `test:audit` step in `check:ci`.
- A project nested below the repository root no longer owes lefthook, commitlint
  or a Renovate config: the root owns them, and `install` does not create them
  inside it.
- A missing git hook is one finding, not two.
- The `/vite-vue` ESLint preset is known to need `eslint-plugin-boundaries`.

## 0.2.0

- New command `codeality install`: plans what closes `doctor`'s open npm and
  repository findings and, with `--write`, applies it. A dry run by default.
- It creates absent files, adds absent keys and raises baseline package ranges;
  a value the project wrote is a `conflict` with the proposed value, never an
  overwrite.
- Packages, locks and hooks change only through the project's own package
  manager, with lifecycle scripts off.
- A project that never adopted the baseline is adopted from the template of its
  framework (`--profile <template>` when there is no single answer).
- `--write` refuses a dirty tree (`--allow-dirty` overrides), journals every
  file it touches and restores it when a command fails.
- `explain` says which checks `install` plans a fix for.
- The `npm:adoption` fix text names `codeality install --write`.

## 0.1.2

- The optional-package catalog expects `@syntopica/test-quality` ^0.8.2 and
  `@syntopica/ui-quality` ^0.11.1.

## 0.1.1

- `doctor` reads ESLint config arrays chained through `.concat()` and `.flat()`,
  and no longer takes the previous entry's trailing comment or a lint pragma as
  the reason for an override.
- A waiver whose `expires` is not a `YYYY-MM-DD` date is rejected.
- Workspace ignore paths such as `foo/` and `./foo` are normalized.
- Lockfiles of two package managers without a `packageManager` field are
  reported as ambiguous.
- Migrations are evaluated from the lockfile on a fresh clone, and are unknown
  when the installed version cannot be resolved.
- Lefthook hooks, commands and jobs that never run (`skip: true`, `only: merge`)
  no longer count as gates.
- `npm:libraries` says whether an available major is blocked or has migration
  records.
- A gate that only a recursive pnpm step above a nested project names is
  unknown, not passing.

## 0.1.0

- New package. The baseline engine that powered `create-baseline` and
  `baseline-estate` moves here unchanged; both commands keep working as thin
  wrappers in `@syntopica/create-baseline`.
- `codeality doctor [path] [--workspace [root]] [--json] [--offline] [--strict] [--only <id>]`:
  one finding model across npm, Python, Dart, Go, Swift and Rust projects, with
  waivers scoped by project and subject, blocked and unknown states that never
  pass, and a per-project verdict table for a workspace. It writes nothing and
  executes no project code.
- New checks: `npm:libraries`, `npm:lockfile`, `ci:trigger`, `ci:gates`
  (replacing the legacy gate coverage in `doctor`, same `gate:<id>` ids),
  `hooks`, `eslint:presets`, `eslint:overrides`, `migration` and
  `tool:freshness`.
- `codeality explain <id>` prints what a check verifies.
- Release migrations: `migrations.json` records, evaluated on every run.
