# Public API (`@syntopica/quality-config`)

Semver applies to **export subpaths** listed below. Import paths not listed here
are **private** and may change without a major bump.

## Stable exports (semver)

| Export subpath                                 | Purpose                                                     |
| ---------------------------------------------- | ----------------------------------------------------------- |
| `@syntopica/quality-config`                    | Barrel re-exporting every factory and constant below        |
| `@syntopica/quality-config/knip`               | `createKnipConfig` — unused files/exports/deps gate         |
| `@syntopica/quality-config/dependency-cruiser` | `createDepCruiserConfig` — module boundary and cycle gate   |
| `@syntopica/quality-config/type-coverage`      | `TYPE_COVERAGE_THRESHOLD` — minimum non-`any` type coverage |
| `@syntopica/quality-config/lefthook`           | `createLefthookConfig` — shared git hook pipeline           |
| `@syntopica/quality-config/jscpd`              | `jscpd.json` — cross-file duplication gate config           |

### `createLefthookConfig(options)`

`options.tadu` (default `false`) is for a repository that keeps a tadu backlog.
The lint and format commands then exclude `.tadu/**`, and `todo/**`, `TODO.md`,
`TODO_LOG.md` and `TODO_HISTORY_INDEX.jsonl` where older versions of tadu kept
it, and a `backlog` command runs `tadu doctor .` on those paths, skipped when
`tadu` is not installed. Without it the output is unchanged.

### `createDepCruiserConfig(options)`

Every option is optional and every default is project-agnostic: the factory
encodes no directory name belonging to any particular repository.

| Option             | Effect                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `scope`            | `'repo'` (default) emits every rule. `'workspace'` emits only `no-orphans`, for a single-workspace cruise.                    |
| `tsConfigPath`     | tsconfig used to resolve path aliases.                                                                                        |
| `orphanExemptions` | Extra `no-orphans` path patterns, on top of the framework-convention ones built in (Nuxt's only in a project that uses Nuxt). |

**`tsConfigPath` resolves relative `paths` against the current working
directory**, not against the config file that declares them - a
dependency-cruiser behavior, not a choice made here. A tsconfig that lives
somewhere other than the directory you cruise from (a framework-generated one,
say) therefore mis-resolves every alias. Cruise from the directory its paths are
written against, or pass a config whose paths are rebased to it.

Use `orphanExemptions` for directories a repo-wide cruise cannot judge - most
often a workspace whose aliases only resolve under its own tsconfig, which you
then cruise separately with `scope: 'workspace'`.

## Stable executables (semver)

| Binary                   | Purpose                                                    |
| ------------------------ | ---------------------------------------------------------- |
| `baseline-env-init`      | Seed a gitignored `.env` from the committed `.env.example` |
| `baseline-hooks-install` | Run `lefthook install` only from the git repository root   |
| `baseline-dupes`         | Run jscpd against this package's canonical `jscpd.json`    |

`baseline-env-init` takes no arguments and always exits 0. It copies
`.env.example` to `.env` in the current working directory, does nothing when
`CI` is set or `NODE_ENV` is `production`, when `.env` already exists, and when
there is no `.env.example`. Wire it into `prepare` so a freshly cloned project
boots with the documented example values instead of failing its startup env
validation.

`baseline-hooks-install` forwards its arguments to `lefthook install` and exits
with its status. It exits 0 without installing when the current directory is not
the git repository root (a package nested in a workspace, whose root owns the
hooks) or is not inside a git repository at all.

`baseline-dupes` takes the paths to scan (a bare call scans `.`) and forwards
every other argument to jscpd, where it wins over the config file. jscpd 5.x is
a Rust binary with no JS config loader, which is why this gate ships as a JSON
file plus a runner rather than as a factory: the config is read in place, never
copied into the consuming repo.

`baseline-type-coverage` takes the directories to search and `--at-least <n>`, a
repo-local bar: below the shared threshold for a project still climbing toward
it, above it to pin a project that has passed it (up to 100). It refuses a value
equal to the shared threshold, which would only restate it.

`--also-ignore <patterns>` adds ignore patterns **on top of** the shared list.
jscpd's own `--ignore` replaces that list instead, so without this a project
with one generated directory to exclude would have to restate every shared
pattern in its own script.

Every export entry except `./jscpd` resolves to **TypeScript source** (`*.ts`)
published in the package, loaded with **ESM** and a TypeScript-aware runner (for
example `jiti` or your bundler) as shown in the package README. `./jscpd`
resolves to the JSON file jscpd itself reads.

## Implementation detail

Internal modules under `src/` that are not re-exported through the table above
are **not** public API.

## `publint`/`attw` findings that are expected, not defects

`publish:check` (`publint --strict && attw --pack . --profile node16`) ignores
two `attw` rules for this package: `cjs-resolves-to-esm` and
`internal-resolution-error`. Both are consequences of the no-build design above,
not resolution bugs:

- **`cjs-resolves-to-esm`** — every export subpath resolves to raw `.ts` ESM
  source; there is no CommonJS build to satisfy a `require()` caller. Consumers
  load these factories with ESM and a TypeScript-aware runtime (`jiti`), never
  `require`.
- **`internal-resolution-error`** — `./knip` and `./dependency-cruiser` import
  `knip`/`dependency-cruiser`, declared as **optional peer dependencies**.
  `attw`'s sandbox only contains this package's own tarball, so it cannot see
  peers a real consumer installs, and flags those imports as unresolved. This is
  the intended shape of an optional peer, not a broken `exports` entry.

## Canonical dependency-cruiser TypeScript configuration

`@syntopica/quality-config/cruise-tsconfig` exports
`withCruiseTsconfig(configPath, operation, { requirePaths = false })`. It
synchronously invokes `operation` with an absolute tsconfig filename and returns
the operation's result. Promise-like results are rejected. The original
configuration and default input location are unchanged, and an exclusively
created temporary file beside the original configuration is removed even if the
operation fails.

The existing required TypeScript peer reads JSONC and inherited configuration.
Alias targets become absolute using the effective baseUrl, or the compiler's
declaring-config origin when baseUrl is absent. The effective baseUrl is
preserved. The latter origin uses checked internal `pathsBasePath` metadata:
compiler versions without an absolute origin fail explicitly, with no CWD
fallback. This does not establish compatibility with every version admitted by
the existing peer range. No-paths configurations use their original filename
unless `requirePaths` is true.

`baseline-deps-graph --cwd-only app` selects only the invoking project's app
directory. Without `--cwd-only`, existing recursive workspace discovery is
preserved for both explicit and default source arguments. In cwd-only mode,
every explicit source must exist or the command fails. Generated projects use
the published runtime and never import the monorepo root runner.
