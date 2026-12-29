# @syntopica/quality-config

## Unreleased

- `baseline-changes` keeps a `.baseline-versions.json` it cannot read, such as
  one with merge conflict markers, and names it in a warning. It used to take it
  for a missing file and overwrite it, with the entries of the Python and Rust
  tools.
- `baseline-audit` works in a bun repository: beside a `bun.lock` or
  `bun.lockb`, and no `pnpm-lock.yaml`, it reads `bun audit --json` instead of
  failing with "pnpm audit did not return JSON".
- `createLefthookConfig({ tadu: true })` also excludes and checks `.tadu/**`,
  where tadu keeps its task files now. `todo/**` stays for a repository that has
  not run `tadu migrate --write`.

### Action required

- `createLefthookConfig()` runs the pre-push secret scan from `scripts:`, since
  lefthook skips `commands:` on a push that only deletes, renames or moves
  files. A project that generates `lefthook.yml` from it needs
  `.lefthook/pre-push/secrets.sh`; copy it from a template or run
  `codeality install --write`.
- `baseline-env-init` writes no `.env` when `CI` is set or `NODE_ENV` is
  `production`. A CI job or a deploy that builds an application has to set the
  variables of `.env.example` in its environment.
- An `expires` in `.baseline-advisories.json` or `.baseline-licenses.json` must
  be a real date written `YYYY-MM-DD`. `baseline-audit` and `baseline-licenses`
  stop with exit 2 on anything else: a value such as `never` sorted after every
  date and waived its entry for good.
- `baseline-licenses` now covers more, so a green project can get findings:
  every installed version of a name, installed `optionalDependencies`, and
  dependencies that are declared and not installed. Install before running it.
- `baseline-deps-graph` exits 1 when it cruised nothing. Remove the script from
  a project without a `tsconfig.json`, or pass the directories that exist.
- An existing `.oxlintrc.json` is the project's own copy. Take the new
  `ignorePatterns` from `@syntopica/quality-config/oxlint` to lint source
  folders called `reports`, `out`, `build` or `coverage`, and add
  `--no-error-on-unmatched-pattern` to the oxlint command in `lefthook.yml`.

### Changes

- `baseline-licenses` reads SPDX expressions with brackets, `WITH` and the
  precedence of `AND` over `OR`; `MIT AND (GPL-3.0-only OR ISC)` was misread. A
  missing root manifest is exit 2 instead of a pass, a private workspace package
  is walked and not judged, and a package without a licence says so instead of
  printing `undefined`.
- `baseline-audit` names the pnpm settings that hide an advisory
  (`audit.ignore`, `auditConfig`) when the report lists fewer than it counts,
  instead of calling the report malformed.
- The commands that run pnpm no longer take npm's entry point for it when
  `npm run` or `npx` starts them.
- `baseline-changes` keeps a `#` line inside a code block with the text around
  it: the rest of an action used to be cut off.
- `baseline-dupes --also-ignore` keeps the `path` entries of the given config
  relative to that config.
- `baseline-deps-graph` removes its temporary tsconfig when it is interrupted,
  and stops with the code of the signal.
- `baseline-type-coverage` reads a solution `tsconfig.json` whose globs or
  aliases look like comments (`@/*`).
- `moduleRoots` accepts `./src/features` and `src/features/`, which matched
  nothing before.
- `no-orphans` exempts the files Nuxt loads by path or auto-import
  (`app/middleware`, `app/plugins`, `app/layouts`, `server/api` and the like) in
  a project that uses Nuxt.
- The oxlint config ignores `build`, `coverage`, `out` and `reports` only at the
  root of a project or of a `packages/*` or `apps/*` workspace. A source folder
  with one of those names was never linted, and a commit that only touched it
  was blocked.
- `createLefthookConfig()` sets `pnpm_config_verify_deps_before_run: 'false'` on
  every pnpm command, so a commit cannot start an install.

## 0.17.4

- perf: `baseline-type-coverage` checks two projects at a time instead of one. A
  repository with several tsconfigs waits less for the same work: same projects,
  same percentages, and reports in the same order. Peak memory is that of the
  two largest projects together.

## 0.17.3

- fix: the dependency-cruiser config excludes the scripts of an HTML coverage
  report instead of every folder named `coverage`. A feature folder with that
  name was skipped along with its imports, and the modules only it used were
  reported as orphans.

## 0.17.2

- `createLefthookConfig()` limits the pre-push secret scan to the commits
  `origin` does not have yet. It used to read the whole history on every push;
  `secrets:check` still does.

## 0.17.1

- fix: the shipped `oxlintrc.json` gives `no-unused-vars` the options the ESLint
  base config has: names that start with `_` and omitted rest siblings
  (`const { id, ...rest } = input`) pass. `lint:fast` rejected code that ESLint
  allows. A project keeps its own copy of the file, so an existing
  `.oxlintrc.json` needs the `rules` block added by hand.

## 0.17.0

- feat: `baseline-changes` compares the installed `@syntopica/*` and
  `eslint-plugin-code-policy` versions with `.baseline-versions.json` and prints
  the `CHANGELOG.md` sections of every release in between, each
  `### Action required` subsection first, then records the installed versions.
  It exits 0, and does not write under `CI` or with `--no-write`.
- The published package now includes `CHANGELOG.md`.

- feat: `createLefthookConfig({ tadu: true })` excludes the tadu backlog from
  the lint and format hooks and adds a `backlog` hook that runs `tadu doctor .`
  when tadu is installed.

## 0.16.0

- fix: include imported CSS in Vite React, Vite Vue, Tauri and Nuxt project
  patterns so Knip follows compiled stylesheet imports in normal and production
  analysis.

- fix: resolve the consumer-installed jscpd and type-coverage CLI entries
  directly, including hoisted workspace dependencies, instead of requiring pnpm
  or invoking another package manager.

- Export `@syntopica/quality-config/cruise-tsconfig` to preserve TypeScript
  alias origins for dependency-cruiser.

- Validate the structure of package audit reports and report incomplete results.

- Keep runtime-used development dependencies visible in Knip production analysis
  and remove stale compatibility hints.

## 0.15.0

### Patch Changes

- fix: omit missing preset entry files and source roots from Knip configuration,
  while preserving caller-supplied patterns. Custom ESLint configurations no
  longer inherit dependency exemptions intended for `@syntopica/eslint-config`
  consumers.

### Minor Changes

- feat: `jscpd.json` scans `dart` and `swift` too, and ignores generated Dart
  (`*.g.dart`, `*.freezed.dart`) and Dart/Swift build output (`.dart_tool`,
  `build`, `.build`). `codeality-dart` and `codeality-swift` embed these
  defaults, kept in step by `pnpm sync-jscpd:check`.

## 0.14.0

### Minor Changes

- feat: `createDepCruiserConfig({ moduleRoots })` adds
  `no-deep-cross-module-import`: under each named root, a module may reach
  another only through its `index`, judged on resolved paths. Opt-in.
- feat: `createKnipConfig` supports `knip --production`. Each preset marks its
  runtime entries and sources as production code and excludes tests, mocks and
  stories in that mode, so it no longer reports runtime dependencies (`vue`,
  `zod`, `@nestjs/core`) as unused. Framework packages read only by their config
  (`astro`, `nuxt`) are ignored in production mode only. The default run is
  unchanged.

## 0.13.2

### Patch Changes

- fix: `createKnipConfig` no longer fails a template whose `check:quality` runs
  `pnpm type-coverage`. A word that only runs another `package.json` script
  (`pnpm <script>`, `pnpm run <script>`) is no longer read as naming the binary,
  so `type-coverage` stays ignored instead of reported unused.
- fix: `lefthook` is left out of `ignoreDependencies` when a Lefthook
  configuration file exists, since knip's Lefthook plugin then resolves it
  itself (from `CI`, or from the installed git hooks).
- fix: an ESLint peer another installed dependency declares as its own peer
  (`typescript-eslint`, hosted by `eslint-plugin-astro`) is no longer ignored:
  knip counts it as used, so the entry was a `Remove from ignoreDependencies`
  hint.

## 0.13.1

### Patch Changes

- fix: `createKnipConfig` no longer leaves configuration hints in a CLI-shaped
  `ts-package` consumer. A caller-supplied `entry` now drops the preset's
  default `src/index.ts` when that file does not exist (it is kept when it does,
  so a library with both an index and a CLI behaves as before), and
  `dependency-cruiser`, `lefthook`, `jscpd` and `type-coverage` are added to
  `ignoreDependencies` only when no `package.json` script names their binary
  directly. When a script does (`"prepare": "lefthook install"`,
  `"deps:graph": "depcruise src"`), knip resolves the package itself and the
  entry used to be a permanent `Remove from ignoreDependencies` hint. New
  optional `cwd` option (defaults to the process cwd) for the project root.

## 0.13.0

### Minor Changes

- feat: `baseline-hooks-install` runs `lefthook install` only from the git
  repository root. Wired into `prepare` instead of a bare `lefthook install`, it
  stops a workspace's packages from rewriting the root's `.git/hooks` in
  parallel, which failed `pnpm install` with
  `could not replace the hook: remove .git/hooks/pre-push`.

## 0.12.1

### Patch Changes

- fix: knip findings every template reported. `gitleaks`, a system binary the
  baseline wires into `secrets:check`, is ignored by default; the nextjs preset
  no longer lists `middleware` and `proxy`, which knip's Next plugin registers;
  the Vite presets no longer list `src/main`, which `index.html` already
  reaches.

## 0.12.0

### Minor Changes

- feat: `baseline-type-coverage --at-least` accepts a value above the shared
  threshold, up to 100, so a repository that has climbed past the shared floor
  can pin its coverage there. A value equal to the shared threshold is still
  refused as a restatement.

## 0.11.1

### Patch Changes

- fix: knip's `includeEntryExports` now defaults per framework.

  knip 6.35 started applying the option to the files its own plugins register,
  so `export default defineConfig(...)` in a vite, astro or nuxt config, and a
  Next.js route's `default`/`metadata`, all reported as unused exports - in six
  of the eight templates, with no export a project could remove. It is now true
  only where the entries are hand-written (`nestjs`, `ts-package`), which is
  where the check ever found anything, and false where the framework owns them.

- fix: dependency-cruiser excludes `.venv` and exempts `.d.mts`/`.d.cts`.

  A repository with a uv project cruised the virtualenv's vendored JavaScript
  and failed on four orphan modules it does not own; a package shipping types
  beside an `.mjs` entry failed on the declaration file itself.

- fix: run pnpm through an entry point Node can execute.

  `baseline-type-coverage`, `baseline-dupes`, `baseline-audit` and
  `baseline-deps-graph` spawned `pnpm` directly. pnpm 11 puts a shebang-less
  `sh` script at its bin path and replaces it with the native binary during
  installation; where that replacement never ran, macOS answers `ENOEXEC` and
  every one of those gates failed with empty output - `type-coverage: FAIL .` on
  a repository measured at 99.82%, and `baseline-dupes: could not run jscpd`.
  The gate blamed its subject for a broken launcher. The runners now resolve
  `npm_execpath`, the executable `pnpm` on PATH, or the `bin/pnpm.mjs` the
  placeholder hands over to, in that order.

## 0.11.0

### Minor Changes

- feat: `baseline-audit` - advisory waivers that expire.

  `pnpm audit --audit-level=high` has one lever, and silencing a judged finding
  means raising it for everything. `baseline-audit` reads
  `.baseline-advisories.json`, keyed by GitHub advisory id, where each entry
  carries a required `reason` and a required `expires`. An expired waiver fails
  the build; an entry missing either field is rejected rather than honoured.
  Because a judged finding now has somewhere to live, the default gate is
  `moderate` rather than `high` - strictly stricter than before.

- feat: `baseline-licenses` - a licence gate for published packages.

  Walks one package's _production_ closure and asserts every licence is
  permissive, with the same `reason`/`expires` allowlist shape. Dev dependencies
  are excluded on purpose: a copyleft test runner is not distributed, a copyleft
  transitive runtime dependency of an MIT package is. `pnpm licenses list` is
  not usable here - inside a workspace it reports the whole store, 986 packages
  for a config package with eight direct dependencies.

- feat: `/commitlint` - conventional-commit rules for the `commit-msg` hook.

  The release tooling already derived the semver bump and the changelog from
  commit subjects, so a subject typed `feature:` instead of `feat:` silently
  dropped a change out of the release notes. Nothing verified it. Two rules from
  the conventional preset are off because they fight how commits are written
  here: `body-max-line-length` rejects a pasted stack trace, `subject-case`
  rejects a subject starting with `TypeScript` or `GitHub`.

- feat: `/oxlint` - a pre-filter config, one category wide.

  `correctness` only. That is the set whose findings ESLint would also reject,
  so oxlint can fail a build in seconds without introducing a second opinion.
  Measured on this repository: `correctness` reported nothing, `suspicious` and
  `pedantic` reported 19 findings, none of which ESLint considers a problem. See
  `OXLINT.md` for why the scope is not wider.

- feat: `createLefthookConfig()` gains a `commit-msg` hook and a `lint:fast`
  pre-commit command.

  The typed lint stays the authority; the two-second pass runs first.

## 0.10.0

### Minor Changes

- fix: `baseline-type-coverage` measured nothing on a solution-style
  `tsconfig.json` and reported `ok`.

  A root `{"files": [], "references": [...]}` contributes no source of its own,
  so type-coverage measured 0 identifiers and exited 0 -- a green gate over an
  entire repository. consumer-g reported `ok  .  0 / 0` and had to keep a
  hand-written runner. Solution configs now contribute their referenced projects
  instead, each measured with `-p`: the same tree reports 194,942 / 195,652,
  41,214 / 41,415 and 184,008 / 184,671.

- fix: discovery descended into gitignored directories.

  consumer-g's `artifacts/bamboobox-findings`, a vendored tree deliberately
  excluded from its root quality scans, was reported as a checked workspace.
  Candidate directories are now put to `git check-ignore` in one pass; a repo
  without git excludes nothing, as before.

- feat: `--ignore-files <glob>`, repeatable, merged with the two built-in
  exclusions.

  For generated or vendored code a project already excludes elsewhere -- a
  migrations directory is the standing case, and it is why consumer-y kept its
  own runner. Not a way to hide `any`s: it adds to the built-in list and cannot
  replace it.

## 0.9.0

### Minor Changes

- feat: `tanstack-start` knip preset.

  TanStack Start has no `index.html` and no `src/main.tsx`: the router is the
  root of the graph and the framework generates `routeTree.gen.ts` from
  file-based routes. Adopting consumer-h under the `vite-react` preset left two
  permanent "Refine entry pattern (no matches)" hints and reached the graph only
  by accident.

## 0.8.1

### Patch Changes

- fix: `createKnipConfig` returns `KnipConfiguration`, not `KnipConfig`.

  `KnipConfig` is a union that also admits a function, so a project spreading
  the factory's result to override one rule got
  `Property 'rules' does not exist on type 'RawConfigurationOrFn'` and had to
  cast the value first. Consumer-s and consumer-m both hit it. Returning the
  object shape makes extending the config the ordinary thing it looks like.

## 0.8.0

### Minor Changes

- feat: `createKnipConfig` accepts `project` and `entry` globs, merged with the
  framework preset.

  Every preset assumes the framework's own layout -- for Next.js, `src/` and
  `app/`. consumer-m predates that convention: `actions/`, `components/`,
  `hooks/`, `services/`, `types/` and six more sit at the repo root, so knip saw
  only `app/` and reported 34 live dependencies as unused. The factory had no
  override, so a repo in that shape could either delete the gate or carry a
  permanent 34-line false report.

  Both options merge rather than replace: a project can tell knip where its
  extra code lives, but cannot silently stop it scanning the directories the
  framework does own.

## 0.7.0

### Minor Changes

- feat: `baseline-type-coverage --at-least <n>` freezes a repo below the shared
  threshold.

  The bar is 99% and the runner had no way to say otherwise, so a codebase that
  measures 96.93% could not wire this gate at all: the choice was an unenforced
  gate or none. Found adopting consumer-k, whose 25 uncovered expressions sit
  almost entirely in one database row mapper -- a real boundary, not sloppiness.

  Freezing at the measured value makes coverage a ratchet: it cannot fall, and
  the number in `package.json` is the debt, visible in every diff that changes
  it. The flag refuses a value above the shared threshold, so it can only ever
  lower the bar for a project that needs it, never restate or raise it.

## 0.6.1

### Patch Changes

- fix: `createKnipConfig` ignores every tool this package's runners spawn.

  `baseline-dupes` spawns `jscpd`, `baseline-type-coverage` spawns
  `type-coverage`, `baseline-deps-graph` spawns `depcruise` - all through
  `pnpm exec`, so a project that wires the runner into its scripts never names
  the underlying tool anywhere knip can see and knip reports a real dependency
  as unused. Only `jscpd` was on the list; found in a consumer the moment its
  `type-coverage` script became `baseline-type-coverage` and `pnpm knip` went
  red on a dependency it uses on every run.

  `dependency-cruiser` is included even though a project calling `depcruise`
  directly resolves it fine: there knip emits a `Remove from ignoreDependencies`
  hint, which is a hint and not a gate failure, and the cost of leaving it off
  is a real dependency silently reported as dead.

## 0.6.0

### Minor Changes

- feat: `baseline-dupes --also-ignore` adds ignore patterns on top of the shared
  list.

  jscpd's own `--ignore` replaces the config's list rather than merging into it.
  Measured on this repo: a config that also ignored `**/cargo-baseline/**`
  scanned 61 files and found 1 clone; adding an unrelated `--ignore` took it to
  109 files and 4 clones, the shared patterns gone.

  That left a project with one generated directory to exclude - committed
  Supabase types, a migrations folder, a cpanel build - restating every shared
  pattern in its own `package.json`, which is the duplication this runner exists
  to remove. Five of the nine repos surveyed carried exactly such an entry.
  `--also-ignore` merges through a generated config that is deleted again on the
  way out, and extends a caller-supplied `--config` when there is one.

### Patch Changes

- fix: `baseline-dupes` no longer mistakes a flag's value for a scan path.

  It split arguments into paths and flags on a leading `-`, which cannot work:
  `--min-tokens 120` and `--config x.json` carry a value that looks like
  neither, so `120` was handed to jscpd as a directory to scan and a `--config`
  value shifted the flag list, silently dropping the flag after it. Arguments
  are now forwarded in the order given, untouched apart from `--also-ignore`;
  the only argument the runner adds is `--config`, and only when the caller did
  not pass one.

## 0.5.0

### Minor Changes

- feat: the jscpd gate ships from here, as `jscpd.json` plus a `baseline-dupes`
  runner.

  `.jscpd.json` was copied byte for byte into the repo root and all eight
  templates, and every adopting project had to copy it again - the only quality
  gate in the set that was hand-maintained duplication rather than shared
  config. It is now one file in this package, read in place.

  jscpd 5.x is a Rust binary that reads JSON only, with no JS config loader, so
  this gate cannot be a factory the way `createKnipConfig` is. `baseline-dupes`
  points jscpd at the packaged config and forwards any extra flag, which wins
  over the file. The config is also resolvable directly, as
  `@busirocket/quality-config/jscpd`.

  `jscpd` stays a devDependency of the consuming project; the runner invokes it
  rather than vendoring it.

- feat: `createKnipConfig` takes options instead of forcing every consumer to
  restate the preset.

  `ignoreBinaries`, `ignoreDependencies`, `ignore`, `includeEntryExports` and
  `drizzle` are now settable. `ignoreDependencies` merges with the ESLint peer
  list rather than replacing it, so a consumer whose layout hides a caller adds
  one entry instead of copying the whole array.

  The four cases that drove this, all found adopting the baseline in real repos:

  - A **drizzle schema aggregator** reports every table as a dead export,
    because `drizzle.config.ts` is the only consumer. Acting on that report
    makes the next generated migration emit `DROP TABLE`. `ignore` excludes the
    file.
  - knip's **drizzle plugin loads `drizzle.config.ts`**, which throws by design
    without `DATABASE_URL`, so the gate needed a live database in CI. Adding the
    file to `ignore` does not stop the plugin; `drizzle: false` does.
  - A **package that is finished but not wired up** reports its entire public
    API as unused under `includeEntryExports: true`, and the obvious reading is
    "delete this package". It can now be set per workspace.
  - `ignoreBinaries` **no longer defaults to `['turbo', 'lhci']`**. Both resolve
    in every template that has them, so the entries only ever produced a
    `Remove from ignoreBinaries` hint a consumer could not silence.

- feat: ship the two runners consumers were copying by hand.

  `baseline-type-coverage` runs `type-coverage --strict` in every workspace with
  a `tsconfig.json`, reading the threshold from the package's own
  `TYPE_COVERAGE_THRESHOLD` so the constant and the gate cannot drift. The
  package exported that number and nothing else, so each consumer wrote its own
  per-workspace loop.

  `baseline-deps-graph` cruises each workspace with that workspace's own
  tsconfig. A single repo-wide cruise takes one `tsConfig`, so in a monorepo it
  resolves at most one `@/*` mapping and `no-orphans` then reports everything it
  could not follow - which is why one adopter dropped dependency-cruiser
  entirely.

### Patch Changes

- fix: drop `@vitest/eslint-plugin` and `eslint-plugin-testing-library` from the
  shared `ignoreDependencies` list.

  knip resolved the real caller for both in all eight templates, so the entries
  were redundant everywhere while still printing a hint.
  `eslint-config-prettier` and the rest stay: they are redundant in four of the
  eight layouts and load-bearing in the other four, which is what the list is
  for. Template hints went from 21 to 5.

## 0.4.0

### Minor Changes

- fix: complete the Next.js file conventions in both knip and
  dependency-cruiser.

  Adopting the standard in a real Next.js 16 project surfaced two presets that
  had fallen behind the framework.

  `createKnipConfig({ framework: 'nextjs' })` listed `middleware.ts`, which Next
  16 renamed to `proxy.ts`. In a project that followed the rename, the proxy was
  reachable from no entry point, so knip reported it and everything only it
  imports as **unused files** while the pattern that no longer matched anything
  produced a `Refine entry pattern (no matches)` hint. The entry now reads
  `{,src/}{middleware,proxy}.ts` - one pattern, because a project has one file
  or the other - and the App Router metadata routes (`sitemap`, `robots`,
  `manifest`, `icon`, `apple-icon`, `opengraph-image`, `twitter-image`) plus
  `global-error` join the existing brace alternation for the same reason.

  `createDepCruiserConfig`'s `no-orphans` exemptions covered `sitemap` and
  `robots` and nothing else of the App Router, so a normal project reported one
  orphan error per route file. Every convention is exempt now, at any depth
  below `app/`, and so is `middleware`/`proxy`.

  The exemptions are written as two patterns - a direct-child form and a nested
  `.*/` form - rather than one with an optional `(.*/)?` directory group,
  because dependency-cruiser runs every `pathNot` entry through safe-regex and
  **abandons the entire rule** when one is rejected, rather than skipping that
  pattern. A nested quantifier there does not narrow the orphan check, it turns
  it off. That trap is now documented in the factory and in
  `docs/standards/quality-gates.md`.

  A Next.js consumer on 0.3.0 that had patched around either gap can delete
  those local patches; a consumer that had not will see false findings
  disappear, so this is a behavior change rather than a patch.

## 0.3.0

### Minor Changes

- fix: cover the `src/app` layout in the knip Next.js preset. (`361dbf3`)

  `createKnipConfig({ framework: 'nextjs' })` rooted its entry globs at `app/`,
  so a project using `src/app/` matched none of them. The consequence is not a
  quiet pass: with no entry matching, knip reports the application's own route
  files as **unused files** and never checks their exports.

  The globs now carry both roots in one pattern
  (`{,src/}app/**/{page,layout,...}.{ts,tsx}`, `{,src/}middleware.ts`), which
  also means neither layout produces a `Refine entry pattern (no matches)` hint.
  `next.config.*` stays root-only, where Next.js requires it.

  A `src/app` project on 0.2.0 that adopts this will see its knip output
  change - the false "unused files" disappear and real dead exports start
  failing the gate - so this is a behavior change, not a patch.

## 0.2.0

### Minor Changes

- feat: check entry-file exports in `createKnipConfig`.

  The generated config now sets `includeEntryExports: true`, so a dead export
  added to a project's entry file (`src/main.ts`, `src/index.ts`) fails the gate
  instead of passing silently. It also sets `ignoreExportsUsedInFile: true`,
  which is the pairing the Primary Unit Rule requires: a top-level declaration
  may not be hidden, so an entry-point helper a file uses only itself still has
  to be exported. An export nothing references at all still fails.

  A project on 0.1.0 that adopts this may start failing `knip` - that is the
  ratchet working, but it is a behavior change, not a patch.

  Coverage is real but partial: it does not reach files a knip framework plugin
  registers as an entry of its own (a Next.js `page.tsx`, a Vite `main.tsx`
  loaded from `index.html`).

- feat: drop `src/app/index.ts` from the `vite-vue` entry list.

  It was there to work around knip not resolving a path-aliased bare `@/app` to
  the directory's `index.ts`. A Vue project should import its composition root
  as `@/app/index` explicitly instead; the extra entry made knip refuse to count
  the entry-to-entry import as usage.

## 0.1.0

### Minor Changes

- feat: initial release. Shared configuration factories for the cross-file
  quality gates, plus one executable.

  - `createKnipConfig` (`/knip`) - unused files, exports and dependencies, with
    per-framework entry globs.
  - `createDepCruiserConfig` (`/dependency-cruiser`) - import cycles, orphan
    modules, package/template boundary, devDependency-in-production, and
    deprecated Node core modules. Takes `scope` (`'repo'` for the whole graph,
    `'workspace'` for a single-workspace orphan check), `tsConfigPath`, and
    `orphanExemptions` for project-specific exemptions. The factory itself
    encodes no directory name belonging to any particular repository.
  - `TYPE_COVERAGE_THRESHOLD` (`/type-coverage`) - minimum non-`any` coverage.
  - `createLefthookConfig` (`/lefthook`) - shared git hook pipeline.
  - `baseline-env-init` - seeds a gitignored `.env` from the committed
    `.env.example`, so a freshly cloned project boots on the documented example
    values rather than failing its startup env validation. Bundlers inline
    `VITE_*`/`NEXT_PUBLIC_*` at build time, so without it a project with no
    `.env` builds a bundle that throws before it renders and shows a blank page
    rather than a useful error. Idempotent, and a no-op without an
    `.env.example`.

  Every export resolves to TypeScript source; consumers load it with ESM and a
  TypeScript-aware runner such as `jiti`. `knip` and `dependency-cruiser` are
  optional peers, needed only for the gates you actually use.
