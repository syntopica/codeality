# Quality Gates Reference

One section per gate: what it detects, where it runs, its threshold, why that
threshold, and how to handle a false positive.

**Never lower a threshold to get green.** If a gate is red, the fix is to fix
the violation, suppress it deliberately (where a suppression mechanism exists),
or open a documented exception in `TODO.md` - never to loosen the gate itself.

## `--max-warnings 0`

**Detects:** any ESLint `warn`-level finding, not just errors. Without this
flag, `complexity`, `max-depth`, `max-params`, `max-lines-per-function`, and
`sonarjs/no-duplicate-string` are advisory only and never fail a build.

**Runs:** in every `lint` script, root and per package/template (for example
`eslint src --max-warnings 0`), and in the `lefthook` pre-commit hook.

**Threshold:** zero. There is no warning budget.

**Why:** a warning nobody is forced to look at is dead configuration. If a rule
is worth having, it is worth failing the build on.

**False positive:** if a rule is systematically wrong for a file's real purpose
(a config file, a generated file, a test fixture), scope it out with an ESLint
`files`/`ignores` override in the relevant `eslint.config.ts` layer, with a
comment explaining why. Do not drop `--max-warnings 0`.

**A numeric budget is worse than no flag.** One repository in the estate ran
`--max-warnings 399` against exactly 399 warnings: a ratchet frozen at the day's
debt that can only ever be raised, and that reads as configured.
`create-baseline --check` reports it separately and more loudly than a missing
flag for that reason. The fix is `pnpm lint:suppress`, which every baseline
project already has - the debt moves into `eslint-suppressions.json`, where
`lint:prune` shrinks it and review can see it.

## `import/no-cycle`

**Detects:** circular imports between modules, at full depth (no `maxDepth`
cap). An earlier version of this rule was capped at `maxDepth: 1`, which only
caught direct A -> B -> A cycles; the longer cycles that actually tangle a large
codebase (A -> B -> C -> A) passed silently.

**Runs:** as part of `pnpm lint` (ESLint, `packages/eslint-config/src/base.ts`),
per file, on every push and pre-commit.

**Threshold:** any cycle is an error (`ignoreExternal: true` - cycles that route
through `node_modules` don't count).

**Why:** modules that import each other cannot be reasoned about or tested in
isolation, and the cost of a cycle rises with the number of files it spans - a
cap at depth 1 defeats the purpose.

**False positive:** a real cycle is not a false positive; break it by extracting
the shared piece both sides depend on into a third module.

## jscpd (cross-file duplication)

**Detects:** duplicated code blocks (minimum 70 tokens) copy-pasted across
different files. This is different from ESLint's `sonarjs/no-duplicate-string`,
which flags a repeated string literal inside a single file; jscpd looks across
the whole tree.

**Runs:** `pnpm dupes` (`baseline-dupes packages scripts` at the
engineering-baseline root; `baseline-dupes .` in templates, over the whole
generated project). Part of `check:ci`; **not** run per-workspace through
Turbo - the per-package `dupes` task was deliberately dropped from `check:ci`
because the root run is the only one that is a genuine cross-file gate.

**Threshold:** `threshold: 1` (max 1% duplicated lines), configured in
`@syntopica/quality-config`'s `jscpd.json`.

**Why 1%:** strict by design. Templates start at 0% duplication; the budget
exists for edge cases (near-duplicate boilerplate that isn't worth abstracting
yet), not as a de facto allowance.

**False positive:** a genuine coincidental match (two files independently
needing the same 70-token shape, e.g. import blocks) should be extracted into a
shared helper if that's practical. If extraction would create worse coupling
than the duplication itself, raise the threshold - but only as a conscious,
documented decision in the PR, never silently to make CI green.

## knip

**Detects:** four findings a reviewer cannot see in a diff - unused files,
unused exports (including exported types), declared dependencies nobody imports,
and imports of dependencies never declared in `package.json`.

**Runs:** `pnpm knip` at the repo root (`knip.config.ts`, understands pnpm
workspaces natively - dead code across `packages/*` is only visible with a
global view), and `pnpm -r --filter "./templates/*" knip` per template (each
template's own `knip.config.ts` imports `createKnipConfig` from
`@syntopica/quality-config/knip` with its own framework/entry glob).

**Threshold:** `error` for `files`, `dependencies`, `devDependencies`,
`unlisted`, `exports`, `types`, `duplicates`; `warn` for `binaries` and
`unresolved` (these two produce real false positives against Turbo and pnpm's
script indirection, which knip's static analysis cannot see through).

**Why these are errors and those two are warnings:** the six error-level
findings are unambiguous - a dead export or an undeclared import is never
correct. `binaries`/`unresolved` have a structural false-positive source (Turbo
task graphs, pnpm's nested `node_modules`) that would make the gate cry wolf.

**Entry-file exports are checked.** `createKnipConfig` sets
`includeEntryExports: true`, so a dead export added to `src/index.ts` or
`src/main.ts` fails the gate rather than passing unseen. Coverage is real but
partial: a file a knip framework plugin registers as an entry of its own
(`app/page.tsx`, `src/main.tsx`) is still outside the option's reach.

Set it to `false` for one case: **a package that is finished but not wired up
yet.** With the default, a delivered-but-unconsumed package reports its entire
public API as unused exports, and the obvious reading of that report is "delete
this package".

```ts
export default createKnipConfig({
  framework: 'ts-package',
  // Consumed by the host app, which does not import it yet.
  includeEntryExports: false,
})
```

**drizzle consumers need two settings, and one of them is not obvious.**

The schema aggregator is the highest-consequence false positive this gate can
produce. `drizzle.config.ts` names one file as THE schema, so every table it
exports is live even though no TypeScript file imports it - knip reports them as
dead, and deleting one makes the next generated migration emit `DROP TABLE`.
Exclude the file from analysis:

```ts
export default createKnipConfig({
  framework: 'nextjs',
  // Every export here is a live table; drizzle.config.ts is the consumer.
  ignore: ['src/schema/schema.ts'],
  // knip's drizzle plugin loads drizzle.config.ts, which throws by design when
  // DATABASE_URL is unset - without this the gate needs a live database in CI.
  drizzle: false,
})
```

Adding `drizzle.config.ts` to `ignore` does **not** stop the plugin loading it.
Only `drizzle: false` does.

**False positive:** a dependency imported only through a dynamic string
(`jiti('@syntopica/quality-config/dependency-cruiser')`) or only by a peer
consumer (a template's ESLint peer dependencies, imported by
`@syntopica/eslint-config` itself, never by the template's own source) needs
`ignoreDependencies` in the relevant workspace's `knip.config.ts`, with a
comment explaining why knip can't see the real caller. Do not disable the
`dependencies`/`unlisted` rule to silence it.

**Expected hints, not failures.** `Remove from ignoreDependencies` and
`Refine entry pattern (no matches)` are hints: knip still exits 0 and the gate
still passes. Both are normal in a consumer, because the shared preset is
written for every layout at once - a project with no `sitemap.ts` has an entry
pattern matching nothing, and a project where knip resolves an ESLint peer
itself has an ignore entry it does not need. Do not patch them out consumer-side
by restating the whole option: a local filter drifts from the preset the moment
the preset changes, and the cost of getting it wrong is a dependency that stops
being checked without anyone noticing.

The preset only carries an entry that is load-bearing in at least one layout.
Nothing is ignored by default under `ignoreBinaries` for that reason - a
consumer that really cannot resolve a binary passes its own:

```ts
export default createKnipConfig({
  framework: 'nextjs',
  ignoreBinaries: ['some-binary-behind-a-pnpm-script'],
  // Merged with the preset's ESLint peer list, never replacing it.
  ignoreDependencies: ['a-peer-this-layout-hides'],
})
```

**Next.js consumers:** `FRAMEWORK_ENTRIES.nextjs` covers the App Router file
conventions, the metadata routes, and both `middleware.ts` and its Next 16 name
`proxy.ts`. If a project puts an entry point anywhere else - a hand-run script
under `scripts/`, for instance - it has to add it, or knip reports that file and
everything only it imports as unused.

## dependency-cruiser

**Detects:** graph-level architecture violations that ESLint's per-file
`import/no-cycle` cannot see across package boundaries: full-depth import
cycles, orphan modules (nothing imports them and they're not a recognized entry
point), `packages/*` importing from `templates/*` (inverting the scaffolding
relationship), a devDependency imported from production code, and imports of
deprecated Node core modules.

**Runs:** two passes, both folded into `check:quality`.

- `pnpm deps:graph` (`depcruise packages templates scripts`) at the repo root,
  for every rule that needs the whole graph. A cycle or a `packages/` ->
  `templates/` edge can span two workspaces, and `no-dev-dep-in-production-code`
  matches on a repo-relative path prefix, so none of these can be split up.
- `pnpm deps:graph:aliased` (`scripts/deps-graph-aliased.mjs`), one cruise per
  workspace that maps a path alias through its own tsconfig `paths` -
  `eslint-plugin-code-policy` and `templates/vue-app` (`@/*`),
  `templates/nuxt-app` (`~/*`). This pass owns `no-orphans` for those three, and
  the repo-wide pass excludes them from that rule entirely.

**Threshold:** `error` on `no-circular`, `no-orphans`, and
`packages-must-not-depend-on-templates`; `warn` on
`no-dev-dep-in-production-code`; `error` on `no-deprecated-core`.

**Why two passes:** dependency-cruiser takes a single `tsConfig` for a whole
cruise. One workspace's alias mapping is wrong for every other workspace - `@/*`
means `eslint-plugin-code-policy/src` in one place and `vue-app/src` in
another - so pointing the repo-wide run at any one tsconfig would produce wrong
edges rather than no edges. Splitting the orphan check per workspace is the only
way to resolve each mapping correctly.

This replaced an earlier `pathNot` list that suppressed the individual files
then known to be affected. That approach silently exempted any _new_ dead file
added to the same directories; whole-workspace exclusion plus a real
per-workspace check does not.

**Consumers get the per-workspace pass as a bin.** `baseline-deps-graph`, from
`@syntopica/quality-config`, cruises every workspace that has a `tsconfig.json`
with that workspace's own config:

```sh
baseline-deps-graph                        # src, app, server, lib
baseline-deps-graph --config .dependency-cruiser.cjs src
```

That covers the ordinary monorepo case, where a repo-wide cruise resolves at
most one workspace's `@/*` and reports everything it could not follow as an
orphan - the reason one adopter dropped dependency-cruiser entirely. This repo
keeps `scripts/deps-graph-aliased.mjs` on top of it for one case the bin does
not handle: Nuxt declares its aliases in the generated `.nuxt/tsconfig.json`,
written relative to `.nuxt/`, and dependency-cruiser resolves relative `paths`
against the working directory, so those need rebasing before a cruise sees them.

`scripts/aliasedWorkspaces.mjs` is the single source for which workspaces those
are. `.dependency-cruiser.cjs` turns it into the repo-wide run's
`orphanExemptions` option, and `scripts/deps-graph-aliased.mjs` cruises the same
list - so adding an alias to a workspace means adding it there and nowhere else,
and an exclusion can never outlive the check that covers it. The list lives in
this repo rather than inside `@syntopica/quality-config` because these directory
names are ours, not every consumer's.

**Gotcha - `paths` resolve against the cwd.** dependency-cruiser resolves a
tsconfig's relative `paths` against the current working directory, not against
the config file that declares them. Where a workspace declares its aliases in
its own root tsconfig the two coincide and it works; Nuxt declares them in the
generated `.nuxt/tsconfig.json` relative to `.nuxt/`, so every aliased import
came back `couldNotResolve` even when `--ts-config .nuxt/tsconfig.json` was
passed directly. `scripts/deps-graph-aliased.mjs` therefore generates a
`.baseline-depcruise.tsconfig.json` per workspace with the paths rebased to the
workspace root, and removes it again afterwards. It reads those paths by walking
the workspace's own `extends` chain rather than restating them, so a renamed
alias cannot drift from what the gate resolves. `enhancedResolveOptions.alias`
is not an option here: it is not in dependency-cruiser's config schema
(`must NOT have additional properties`).

**False positive:** a file that is loaded by filename convention rather than by
import (a framework config file, a Next.js special file, a Nuxt
`app.vue`/`pages/` file, an ESLint rule-tester fixture) is excluded with a
`pathNot` regex on the `no-orphans` rule, with a comment recording how it was
verified (`depcruise --output-type json`) - never by turning the rule off. The
App Router conventions, the metadata routes and `middleware`/`proxy` are already
in `createDepCruiserConfig`'s built-in list, so a Next.js consumer should not
need to restate them.

**Every `pathNot` entry goes through safe-regex, and one rejection disables the
whole rule.** dependency-cruiser prints
`rule {...} has an unsafe regular expression. Bailing out.` and stops checking
orphans entirely - it does not skip the bad pattern and keep the others, so an
addition that trips it turns the gate off rather than narrowing it. Nested
quantifiers are the trigger: `(^|/)app/(.*/)?(page)\.tsx?$` is rejected for its
`(.*/)?` group, while the equivalent written as two patterns - one for the
direct child, one with `.*/` for the nested case - is accepted. Read the error
carefully: it names the rule, never the pattern that caused it.

## type-coverage

**Detects:** expressions whose type is `any`, including an `any` that arrives
through a generic argument (`--strict`). The threshold is 99% per workspace.

**Runs:** `pnpm type-coverage`, which is the `baseline-type-coverage` bin
shipped by `@syntopica/quality-config`, and inside `pnpm check:quality`. One run
per workspace that has its own `tsconfig.json`, discovered by walking the
directories given as arguments (or the working directory when none are). The
threshold is read from `TYPE_COVERAGE_THRESHOLD` in the package's own source
rather than restated in the runner, so the published constant and the gate
cannot drift.

```sh
baseline-type-coverage            # every workspace under the cwd
baseline-type-coverage packages   # only under these directories
```

A consumer used to have to copy this repo's script and edit its globs. It is
part of the package now.

**Excluded, and only these:** framework build output (`.next/`, `.nuxt/`), whose
`any`s belong to the generator, and tests, where casting a rule or a mock to
`any` is the point. Everything else counts.

**Earlier failure, and why it was not real.** This gate was recorded as blocked
on `type-coverage-core` throwing
`TypeError: Cannot read properties of undefined (reading 'Unknown')` while
reading `ts.SyntaxKind.Unknown`, attributed to this repo's
`npm:@typescript/typescript6` alias. The attribution was wrong. The failing runs
were invoked through `npx`, which installs `type-coverage` into its own cache
directory, so `require('typescript')` resolved from there rather than from the
workspace and returned a module without `SyntaxKind`. Installed as a workspace
dependency it resolves this repo's aliased TypeScript and runs normally -
`packages/eslint-config` reported 99.74% on the first such run. A tool that
consumes the TypeScript compiler API has to be resolved from the same tree as
the compiler; running it through `npx` cannot be a test of compatibility.

**What it caught on adoption:** `NestFactory.create()` returns
`INestApplication<any>`, so `templates/nestjs-app/src/main.ts` sat at 96%. Fixed
by annotating the binding as `INestApplication<unknown>`, which type-checks and
takes the template to 100%.

## ESLint suppressions ratchet

**Detects:** new lint violations against a frozen baseline, on a codebase that
had pre-existing debt at adoption time. The gate is `lint` itself - plain
`eslint --max-warnings 0` already fails with an explicit message when a
suppression recorded in `eslint-suppressions.json` is no longer needed (the
violation it names doesn't occur anymore).

**Runs:** three separate scripts, each with a distinct role:

- `lint` - `eslint src --max-warnings 0`. The gate. Checks new code against the
  rules and checks the committed `eslint-suppressions.json` for staleness.
- `lint:suppress` - `eslint src --suppress-all`. Freezes every current violation
  into `eslint-suppressions.json`. Run once, when adopting on an existing
  codebase with debt.
- `lint:prune` - `eslint src --prune-suppressions`. The cleanup command a human
  runs after fixing real debt, to remove the now-stale suppression entries from
  the file.

**Threshold:** the suppression count in the committed
`eslint-suppressions.json`. It can only go down - see the trap below for why.

**The trap: do not put `--prune-suppressions` inside `lint`.** This looked like
the natural way to wire the ratchet and was tried first in this repo's own
history. It silently disables the gate: ESLint writes the pruned suppressions
file to disk _before_ it evaluates whether any suppression is unused, so a
`lint` run with `--prune-suppressions` always sees a freshly-emptied file and
passes - every time, regardless of whether new debt was introduced. The
suppression count could grow forever and the gate would never turn red.
`--prune-suppressions` is a cleanup command, not a check; keep it on
`lint:prune` only, and keep `lint` at `--max-warnings 0`.

**Why this instead of betterer:** the original design considered
[betterer](https://github.com/phenomnomnominal/betterer) for the freeze/ratchet
pattern. It's unmaintained (latest is a 2024-12-01 alpha) and its stable line
predates ESLint flat config. ESLint 10.8.0 ships the same capability natively.

**False positive:** none in the usual sense - a suppression going stale means
the underlying violation is gone, which is the success case, not a failure to
handle. If `lint:suppress` is run again to "fix" a red `lint`, that re-freezes
debt someone already paid off; never do that to clear a failure.

## vitest / testing-library rules

**Detects:** defects a green test run doesn't surface - a committed `.only` that
silently skips the rest of the suite (`vitest/no-focused-tests`), a test with no
assertion (`vitest/expect-expect`), duplicate test titles
(`vitest/no-identical-title`), conditional `expect` calls
(`vitest/no-conditional-expect`), and Testing Library queries whose promises are
never awaited (`testing-library/await-async-queries`, `await-async-utils`).

**Runs:** as an ESLint layer (`createTestingConfig`, folded into
`createCodeQualityConfig` in `@syntopica/eslint-config`) matched against
`**/*.{test,spec}.{ts,tsx}`, `**/__tests__/**`, `**/test/**`. Every template
inherits it automatically through the shared `code-quality` layer - there is no
separate script to wire.

**Threshold:** `error` on the rules listed above, plus
`testing-library/no-container` and `prefer-screen-queries`; `warn` on
`vitest/no-disabled-tests` and `testing-library/no-node-access` (a deliberately
`.skip`'d test, or a rare direct DOM assertion, isn't always wrong the way a
focused test or an unawaited query is).

**Why:** `eslint-plugin-vitest` is deprecated; `@vitest/eslint-plugin` is its
maintained successor and is what this repo uses.

**False positive:** `no-node-access` is the one likely to fire on legitimate
code (asserting on a DOM node property Testing Library doesn't expose a query
for). Add a narrow, commented `eslint-disable-next-line` at the call site rather
than turning the rule off repo-wide.

## Suite time budget (`test-budget-seconds`)

**Detects:** a suite that passes and has quietly grown past what anyone will
wait for - the failure a green run never surfaces. One consumer's suite reached
31 minutes before anybody measured it; a profile found a checker re-parsing the
same file 620 951 times per run (2026-09-22).

**Runs:** in `codeality-py gate`, on the pytest stage, which always carries
`--durations=10`. Past the budget the stage reports `over-budget`, exits 1 like
any finding, and its detail holds the slowest-tests table and the procedure in
`docs/standards/testing.md#suite-time-budget`. Vitest projects have no separate
tool: `vitest run --reporter=verbose` gives the per-test times and `check:ci`'s
timeout is the budget.

**Threshold:** `test-budget-seconds = 300` in a scaffolded `codeality-py.toml`.
Unset, the suite is unbudgeted, so upgrading changes nothing until a project
writes the number. Lower it as the suite gets faster; a budget is a ratchet.

**Why:** the fix order matters - profile, memoise on the immutable input, walk
in the runtime, prove identical output, then parallelise, then lock what is
shared - and a red gate is what makes someone start at step one instead of at
"add workers".

**False positive:** a loaded machine. The same suite measured 240 s and 331 s
within an hour on a box at load 25. Read the number with `uptime` beside it
before profiling anything, and set the budget with headroom for CI runners.

## gitleaks

**Detects:** committed secrets by regex + entropy against gitleaks' default
ruleset (`useDefault = true` in `.gitleaks.toml`), plus two allowlist entries
for `pnpm-lock.yaml` and `Cargo.lock` (their integrity hashes read as
high-entropy strings but cannot hold a live credential).

**Runs:** in CI (`security` job, `gitleaks/gitleaks-action@v2`, full git history
via `fetch-depth: 0` - a shallow clone cannot see a secret committed three
commits ago), and locally in the `lefthook` `pre-push` hook
(`gitleaks git --no-banner --redact --log-opts="HEAD --branches --tags --not --remotes=origin"`,
only the commits `origin` does not have yet). The hook entry is a lefthook
script, `.lefthook/pre-push/secrets.sh`, not a command: lefthook skips every
command on a push that only deletes, renames or moves files
([lefthook#1612](https://github.com/evilmartians/lefthook/issues/1612)). Any
other scan of the pushed commits belongs under `scripts:` too.

**Threshold:** any finding fails. There is no severity tiering.

**Known limit, verified directly (gitleaks 8.30.1):** gitleaks does **not**
reliably catch a bare secret with no surrounding context. A file containing only
a 40-character AWS secret access key value (no `aws_secret_access_key =` prefix,
no other context) produces **zero findings** - confirmed by testing it directly.
The same value with a recognizable variable-name prefix _is_ caught, by the
generic high-entropy rule, not an AWS-specific one. By contrast, an AWS access
key ID (`AKIA...`, 20 chars) and vendor tokens with a distinctive prefix and
length (a GitHub PAT, `ghp_` + 36 chars) _are_ detected reliably on their own,
because their rules match a fixed prefix rather than relying on entropy plus
context. **Do not treat a clean gitleaks run as proof a file has no secrets in
it** - it's a net with a real hole in it, not a guarantee. Build output is
deliberately not exempted from the scan for the same reason: a bundler `define`
or a `NEXT_PUBLIC_*` value can bake a real secret into a generated artifact.

**False positive:** a real non-secret that matches (a lockfile hash, a test
fixture that looks like a token) goes into `[allowlist] paths` in
`.gitleaks.toml` with a comment justifying it. Never add `dist/`, `coverage/`,
or `target/` wholesale to the allowlist - that's exactly the built-output class
the config deliberately does not exempt.

## `baseline-audit` (advisories with an expiry)

**Detects:** known vulnerabilities in resolved dependencies, against the npm
advisory database - and, separately, waivers that have gone stale.

**Runs:** `baseline-audit --level moderate` (`audit:check` script), in the
`security` CI job.

**Threshold:** `moderate` and above. Stricter than the `high` it replaced.

**Why the level could drop.** `pnpm audit --audit-level=high` has exactly one
lever, so silencing a finding that has already been judged means raising the bar
for everything. Two advisories sat below that line here, documented as prose in
`TODO.md` that nothing re-checked and nothing expired. `baseline-audit` reads
`.baseline-advisories.json`, keyed by GitHub advisory id, where each entry
carries a **required** `reason` and a **required** `expires`, a date written
`YYYY-MM-DD`. An expired waiver fails the build. An entry missing either field,
or whose `expires` is not a date, is rejected rather than honoured, because a
silent waiver and a missing gate look identical from outside. Once a judged
finding has somewhere to live, moderate findings stop being noise and the gate
can sit lower.

**False positive:** there is no such thing here - only a decision. Either the
finding is reachable, in which case move the dependency forward as
[Vulnerable transitive dependencies](./vulnerable-dependencies.md) describes, or
it is not, in which case write the argument into `.baseline-advisories.json`
with a date on it. Never raise `--level` to silence one finding.

## `baseline-licenses`

**Detects:** a non-permissive licence anywhere in a published package's
production dependency closure.

**Runs:** `baseline-licenses` as the first step of each package's
`publish:check`.

**Threshold:** every licence in the closure must be permissive (MIT, ISC,
Apache-2.0, the BSD family, 0BSD, CC0, Unlicense, Zlib, BlueOak, Python-2.0), or
waived in `.baseline-licenses.json` with a `reason` and an `expires`. SPDX
expressions are evaluated properly: `MIT OR Apache-2.0` passes on either term,
`A AND B` needs both. A dependency that is declared and not installed also
fails, because its licence cannot be read; an optional one missing on this
platform is skipped.

**Why:** six packages here publish under MIT and nothing verified that a
transitive dependency had not introduced copyleft into that tree. It had not -
the four copyleft packages in the workspace (`sharp-libvips`, `axe-core`,
`lightningcss`, `node-forge`) are all reached through templates and dev
tooling - and nothing would have noticed if that changed.

**Why not `pnpm licenses list`:** inside a workspace it reports the whole store.
For a config package with eight direct dependencies it returns 986 packages,
which cannot answer the only question that matters. The gate walks the closure
from the manifest instead, resolving through pnpm's symlinks (`realpath`) so it
lands in `.pnpm/<hash>/node_modules/` where a package's own dependencies
actually live.

**False positive:** a dev-only dependency will never appear - the walk follows
`dependencies` and `optionalDependencies` only, on purpose. A copyleft test
runner is not distributed; a copyleft transitive runtime dependency of an MIT
package is.

## oxlint (pre-filter)

**Detects:** the correctness-level breaks that need no type information.

**Runs:** `lint:fast` (`oxlint --deny-warnings .`), as the first step of
`check:ci` and the first pre-commit command.

**Threshold:** the `correctness` category, denied. One category, deliberately.

**Why:** typed linting over a few thousand files takes minutes, and on the
largest repository in the estate it needed `--max-old-space-size=6144` and a
35-minute timeout before it stopped dying at `exit 134`. A gate that slow is one
people learn to skip. oxlint covers the same files in about two seconds.

**Why not wider:** `correctness` is the set whose findings ESLint would also
reject, so the pre-filter never disagrees with the authority. Measured here,
`correctness` reported nothing while `suspicious` and `pedantic` reported 19
findings - `Array#sort` versus `Array#toSorted`, a dangling underscore in
`__dirname` - none of which ESLint considers a problem. A pre-filter with its
own opinion is a second linter, and the fast gate becomes the one people argue
with. See `packages/quality-config/OXLINT.md`.

**It does not replace ESLint.** No type information means no
`no-floating-promises`, no `no-unnecessary-condition`, nothing from
`strictTypeChecked` - which is most of what the baseline actually enforces.
`checkGateCoverage` will not accept oxlint as satisfying the `lint` gate.

## commitlint

**Detects:** a commit subject that does not parse as a conventional commit, or
whose type is not in the allowed set.

**Runs:** the `commit-msg` lefthook hook (`pnpm exec commitlint --edit {1}`).

**Threshold:** `type-enum` is an error; `subject-case`, `body-max-line-length`
and `footer-max-line-length` are off.

**Why:** the release tooling derives the semver bump and the changelog from
commit subjects, so a subject typed `feature:` instead of `feat:` silently drops
a change out of the release notes and can turn a minor into a patch. This hook
is the only place it can be caught - by the time the tag is cut the message is
already history.

**Why three rules are off:** `body-max-line-length` at 100 rejects a pasted
stack trace or a URL, which is exactly the context worth keeping in a body.
`subject-case` rejects a subject that starts with an identifier capitalised in
the code (`TypeScript`, `ESLint`, `GitHub`).

**Backlog commits are `docs(todo):`, not `todo:`.** Several repositories wrote
`todo: ...` for a `TODO.md` change before any of them ran this hook, and the
hook rejects it. `todo` is not added to the set: the release tooling maps every
type to a changelog section or to none, and a backlog edit is a documentation
change with nothing to release. `docs(todo): close the audit item` keeps it out
of the changelog and still finds it with `git log --grep '(todo)'`.

## size-limit (bundle budget)

**Detects:** a dependency or a refactor that grows the shipped bundle.

**Runs:** `size` (`size-limit`), appended to each client template's
`perf:check`.

**Threshold:** per template, set from the measured brotli size with roughly 15%
headroom - 72 KB for vite-react and tauri, 58 KB for vue, 172 KB for Next, 85 KB
for Nuxt. Astro's budget covers `dist/**/*.{js,css,html}` at 10 KB against a
measured 262 B, because Astro ships no JavaScript unless an island asks for it
and a JS-only glob would have no files to measure.

**Why:** Lighthouse measures the rendered page; it does not tell you that a
dependency added 400 KB of JavaScript. For the widget templates in particular -
they ship into someone else's page - this is the gate with the most direct user
impact, and there was none.

**False positive:** a budget that is genuinely too tight is raised in the same
commit as the change that needs it, with the new measured number in the message.
Never raised to make an unexplained jump green.

## Mutation testing (`eslint-plugin-code-policy` only)

**Detects:** a test that executes a line without asserting anything that would
notice if the line were wrong.

**Runs:** `pnpm --filter eslint-plugin-code-policy run mutation`, on demand.
**Not a CI gate.**

**Threshold:** `thresholds.break` at 60, which is where the first run measured.

**Why here and nowhere else:** a rule that silently stops reporting stops
protecting every repository that installs the plugin, and every one of them
still shows a green build. Coverage cannot see that distinction. The first run
scored 60.80% against a suite with ~100% line coverage: 678 mutants killed, 374
survived.

**Why not a gate:** a run takes over a minute and a surviving mutant is a
question for a human ("is this branch worth a test?") rather than a build
failure. The threshold is set at the measured floor so the number can only
ratchet upward; raising it is tracked in `TODO.md`.

## `create-baseline --check` (conformance)

**Detects:** gates that are installed but not invoked.

**Runs:** `conformance` at this repo's root, in the `quality` CI job; and in
each adopting repository's own CI.

**Threshold:** seven checks, all errors except hooks: `--max-warnings 0` present
and not a numeric budget; every gate reachable from what CI actually runs; a
workflow that fires on push or pull request; every action pinned to a commit
SHA; coverage produced and thresholded; lefthook installed into `.git/hooks`
(warning); dependency ranges able to resolve the pinned baseline.

**Why:** the previous `--check` asserted that four packages appeared in
`package.json`. It reported "checks OK" for a repository with no CI, a `lint`
script that ignored warnings, and a `check:ci` that skipped four gates. Adoption
was measured by presence, so drift in enforcement was invisible by
construction - which is where every finding in the estate sweep traced back to.

**Measured from CI, not from a name.** The entrypoints are whatever scripts the
workflows invoke. Asserting that a workflow says `check:ci` was the wrong
question: the best-wired repository in the estate runs every gate as its own
step and never uses that word.

**False positive:** waive by finding id in `baseline.exceptions.json`, with a
required `reason` and an optional `expires` that is enforced. A monorepo root
whose `lint` and `test` delegate to workspaces is reported as informational
rather than failing, and should be checked inside each workspace.

## `baseline-estate` (the whole estate at once)

**Detects:** the same seven checks, across every directory under a root that
depends on a `@syntopica/*` package.

**Runs:** `pnpm estate ~/p`, on demand and before a release.

**Threshold:** exits non-zero when any consumer has an error-level finding.

**Why:** every release of these packages was already being A/B'd by hand against
the repositories that consume them, and that routine caught three defects the
templates and the unit tests both missed. This is that routine as one command.
The estate is the release's blast radius; publishing into a red one is the
mistake it exists to prevent.

## actionlint and zizmor

**actionlint detects:** invalid GitHub Actions workflow syntax - bad `runs-on`
values, undefined expression contexts, shellcheck-style issues inside `run:`
blocks.

**Runs:** `actionlint` (`workflows:check` script) locally, repo root only -
workflows only exist at the root of a repo, never per package. In CI, the
`security` job runs the equivalent `raven-actions/actionlint@v2` action directly
rather than the `workflows:check` script; both run the same tool against the
same workflow files.

**Threshold:** any finding fails.

**Why:** a broken workflow file only announces itself when a push or PR triggers
CI and the job fails to even start; linting it locally and in CI catches that
before it reaches a real run.

**False positive:** actionlint occasionally doesn't know about a newer action
input; pin the action version precisely and, if the false positive persists,
suppress the specific line with an actionlint `# actionlint-ignore` comment
naming the rule, not by removing the check from CI.

**zizmor detects:** what actionlint does not - workflow _security_ rather than
workflow syntax. Template injection through `${{ github.event.* }}`, actions
pinned to a movable tag, over-broad `GITHUB_TOKEN` permissions, dangerous
`pull_request_target` triggers. Neither tool subsumes the other, and both run in
the `security` job.

**Actions are pinned to commit SHAs, not tags.** A tag is mutable: whoever
controls the action repository can move `v6` to any commit at any time, and
every workflow referencing it runs the new code on the next push with no diff
anywhere in this repo to review. This is the shape of the tj-actions compromise.
The tag name stays as a trailing comment so an update tool can still offer the
upgrade and a reader can still tell the version. `codeality doctor` reports a
tag in any repository and `codeality install` pins it. The pins this repository
renders for others are compared with the latest releases by `release:check`
(`scripts/check-action-pins.mjs`, which ignores one younger than seven days),
because Dependabot reads `.github/workflows` only. By hand, resolve a SHA with
`gh api repos/<owner>/<repo>/git/ref/tags/<tag>`, dereferencing a second time
through `git/tags/<sha>` when it reports an annotated tag.

**Two zizmor thresholds, on purpose.** The scaffolded CI runs it unfiltered,
because a new repository starts with no finding to excuse. Across an estate,
`codeality doctor --workspace --only workflow:zizmor` counts severity `high`
with confidence `medium` or more: that is the number to bring to zero first.

## publint / attw

**Detects:** broken package `exports` maps, incorrect `main`/`types` fields, and
CJS/ESM resolution mismatches that only surface for a consumer, never in the
publishing repo's own tests - `publint` checks the packaged output against npm
packaging conventions; `@arethetypeswrong/cli` (`attw`) simulates how TypeScript
resolves the package's types under different `moduleResolution` settings.

**Runs:** `publish:check`
(`publint --strict && attw --pack . --profile node16`), only in the six
published packages under `packages/*` (`eslint-config`, `prettier-config`,
`tsconfig`, `quality-config`, `create-baseline`, `eslint-plugin-code-policy`) -
templates are `private: true` and never published, so the check doesn't apply to
them. `cargo-baseline` is the seventh package under `packages/*` and is
correctly excluded: it's a Rust crate, not an npm package.

**Threshold:** any `publint --strict` finding, or any `attw` finding not
explicitly ignored, fails.

**Why `--profile node16`:** matches the oldest resolution behavior these
packages commit to supporting; a package that resolves under `node16` also
resolves under every newer `moduleResolution` mode.

**Known, accepted ignores:** `eslint-config` and `quality-config` run
`attw --pack . --profile node16 --ignore-rules cjs-resolves-to-esm internal-resolution-error`.
Both packages export raw TypeScript source with no build step, loaded by
consumers via `jiti`/ESM, never `require()` - so `cjs-resolves-to-esm` is
expected, not a defect. `internal-resolution-error` fires because `attw`'s
sandbox only contains the package's own tarball, so it can't see the optional
peer dependencies (`knip`, `dependency-cruiser`) that a real consumer installs.
See each package's `PUBLIC_API.md` for the full explanation before adding a new
ignored rule elsewhere - an ignored `attw` rule needs the same evidence, not a
copy-paste of these two.

**False positive:** confirm the finding is one of the two documented cases above
before ignoring a new `attw` rule; anything else in a published package is a
real defect for a consumer.

## lefthook

**Detects:** nothing by itself - it's the delivery mechanism that runs the fast
subset of the other gates locally, before a commit or push leaves the machine.

**Runs:** `pre-commit` (parallel, staged files only) - ESLint
(`--max-warnings 0 --no-warn-ignored`) and `prettier --check`. `pre-push` -
`gitleaks git --no-banner --redact --log-opts="HEAD --branches --tags --not --remotes=origin"`,
over the commits `origin` does not have yet, from a `scripts:` entry (see
gitleaks above).

**Threshold:** whatever the underlying tool's threshold is (see the ESLint and
gitleaks sections above).

**Why type-check and tests are excluded:** deliberately. They're slow, CI
already covers them, and a hook that takes 40 seconds gets disabled by the team
within a week. The hook trades completeness for something that actually stays
turned on.

**False positive:** if a hook blocks a commit for a reason that will also be
caught by CI, that's the hook working as intended, not a false positive. If a
hook command itself misbehaves (wrong glob, wrong working directory), fix
`lefthook.yml`/`createLefthookConfig` - never `git commit --no-verify` as a
standing habit.

## Dependency updates

The baseline neither installs nor requires Renovate. Update dependencies with
`ncu -u` followed by the gate, or run a bot of your choice. A repository that
does have a Renovate config is checked by `codeality doctor` (`renovate`): it
must set `minimumReleaseAge`, so that a compromised release has time to be
caught, and must not turn off updates for the baseline packages.

## Performance budget (Lighthouse, `perf:check`)

**Detects:** Core Web Vitals and Lighthouse category regressions against each
template's `.lighthouserc.json` budget.

**Runs:** `pnpm perf:check` (`turbo run perf:check`), as its **own CI step**,
separate from and after `check:ci` in the `verify` job - **not** part of
`check:ci` and **not** part of `check:quality` or `check:security`.

**Why it's CI-only and not in `check:ci`:** Lighthouse cannot obtain a first
contentful paint under headless Chrome on macOS. Verified both in an automated
shell and by a maintainer in an interactive terminal - same `NO_FCP` failure,
same exit 1, unchanged by `--headless=new --no-sandbox`. Folding it into
`check:ci` made the local pipeline permanently red on every template that could
build (real regressions were indistinguishable from the platform failure) and
pass vacuously (`0 URL(s), 0 total run(s)`) on the rest. As a step on
`ubuntu-latest`, where Chrome paints normally, the budget is enforced for real
without making `pnpm check:ci` unrunnable for anyone developing on a Mac. **Do
not move `perf:check` back into `check:ci`** - that regresses exactly the
problem this split fixed.

**False positive:** a budget regression from a deliberate, justified change (a
new above-the-fold image, a required third-party script) is fixed by updating
the specific `.lighthouserc.json` budget in the same PR as the change that
caused it, with the reason in the commit message - not by dropping `perf:check`
from CI.

## Running the gate's steps at the same time

A gate written as `a && b && c` takes the sum of its steps. Give each group that
does not depend on the others a `gate:` script and let pnpm run them together:

```json
{
  "check:all": "pnpm lint:fast && pnpm type-check && pnpm run --no-bail --aggregate-output \"/^gate:/\"",
  "gate:quality": "pnpm check:quality",
  "gate:rust": "cd src-tauri && cargo clippy --workspace --all-targets -- -D warnings --force-warn unused_crate_dependencies && cargo baseline test",
  "gate:static": "pnpm lint && pnpm format:check",
  "gate:unit": "pnpm test"
}
```

- Keep the checks that take a second and catch most mistakes in front.
- Keep the groups to four or fewer, about as long as each other. The longest one
  is the gate's time, so split that one first.
- Cargo commands stay in one group: they wait for the same build directory.
- `--no-bail` reports every group that fails and still exits non-zero. Without
  it pnpm kills the other groups half-way, which can leave a compiler or a test
  database running.
- `--aggregate-output` prints each group as one block, so a failure can be read.

This belongs to one package. In a monorepo, Turborepo already does it per
package and caches the result.

## `check:quality` names the step that fails

`pnpm check:quality` runs `scripts/check-quality.mjs`, which drives its six
gates in order and prints `check:quality: FAIL     <step> (exit <code>)` before
exiting with that step's code. Same semantics as the `pnpm a && pnpm b && ...`
chain it replaces - first failure stops the run - but the failing gate is named
rather than left to be recovered from the log. Re-run just that gate with
`pnpm run <step>`.

**A cold-run failure that is not a gate failure:** pnpm does not relink a
workspace package's binaries when only that package's `bin` map changes. A
`node_modules` installed before `@syntopica/quality-config` gained
`baseline-type-coverage` still has no symlink for it, and `pnpm type-coverage`

- a step of `check:quality` - dies with
  `sh: baseline-type-coverage: command not found`. `pnpm install` reports
  "Already up to date" and does not fix it, `--force` included. Deleting
  `node_modules/.pnpm-workspace-state-v1.json` and
  `node_modules/.package-map.json` and reinstalling does. CI installs from
  scratch and never sees this.
