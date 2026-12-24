# Changelog

## Unreleased

### Action required

- `BDB001`, `BDB003` and `BDB802` can report problems the previous release
  missed, and stop reporting others. Fix or record what is new, then run
  `codeality-db baseline update` to drop the entries that no longer apply.
- Every `BDB100` finding has a new line and most have a new fingerprint, because
  the old ones named the statement before the real one. Check that `check`
  reports no migration hazard you did not know, then run
  `codeality-db baseline update`.
- The Soda, Drizzle and Kysely lint stages now fail (exit 3) where they used to
  pass without a verdict: a Soda check that could not be evaluated, a source
  file ESLint cannot parse.
- `check` and `baseline update` now stop on a released Kysely migration that was
  deleted or renamed. Restore it, or accept it with
  `codeality-db baseline update --accept-edit <name>`.
- The hash of a Kysely migration that inserts generated values changes once.
  Accept it the same way.
- A key that a section of `codeality-db.json` does not know is now a
  configuration error (exit 2). Correct or remove the key the message names.
- The gate fails (exit 3) in a Supabase project that has `SUPABASE_ACCESS_TOKEN`
  set and is not linked; the audit used to be skipped without a word. Run
  `codeality-db init --apply` to get the workflow that links the project and set
  the repository variable `SUPABASE_PROJECT_ID`, or set `audit.inGate` to
  `false`. The perf stage does the same with `SUPABASE_DB_PASSWORD`.
- `BDB310/dynamic-raw-sql`, `BDB320/float-money` and `BDB330/column-type-drift`
  can report problems the previous release missed.

### Minor Changes

- feat: the static rules judge the schema the whole migration set leaves, so a
  problem a later migration fixed is no longer a permanent finding and one it
  introduced is reported. `BDB001` follows `alter policy` and `drop policy`;
  `BDB003` follows `drop table`, `rename to`, `set schema` and
  `disable row level security`; `BDB005` follows `alter function`,
  `create or replace` and `drop function`. Findings still reported keep their
  fingerprint.
- feat: `BDB802` and `BDB803` know the keys that `alter table ... add column`
  and a second action of one `alter table` add, and forget the ones a migration
  drops.
- feat: `BDB320/migration-missing` reports a released Kysely migration that was
  deleted or renamed, which Kysely's migrator refuses at deploy time.
- feat: `kysely.camelCase` compares the live schema with a type written for
  Kysely's `CamelCasePlugin`.
- feat: the workflow `init` writes installs the Supabase CLI and links the
  project, so the audit and perf stages run in CI. An untouched earlier workflow
  is upgraded.

### Patch Changes

- fix: `init` leaves out of the Drizzle and Kysely roots a folder that holds no
  JavaScript or TypeScript file; it made the next `check` stop with exit 3.
- fix: `init` leaves out of `sqlite.files` the databases git ignores, and names
  them.
- fix: `--project` through a symbolic link reports paths relative to the
  project.
- fix: `BDB004` reads the quoted `"auth"."uid"()` that `supabase db dump`
  writes, and accepts a wrapped call written across several lines.
- fix: `BDB001` reports `using ((true))`.
- fix: `BDB002` reads a policy whose quoted name contains `on`.
- fix: `BDB003` leaves temporary tables out and reads
  `enable row level security` among several actions.
- fix: `BDB005` reads the options of a function and not its body, and the quoted
  `SET "search_path"` a dump writes.
- fix: `BDB802` no longer takes equality on one column of a composite key for a
  unique match.
- fix: `BDB803` reads `using "btree"`, and inline keys on a column whose type,
  default or check has a comma or parentheses.
- fix: a dollar-quote tag with digits (`$fn1$`) and an escaped quote in an
  `E'...'` string no longer break the split into statements.
- fix: `BDB100` names the line and the statement squawk reported. squawk counts
  lines from 0, so each finding sat one line too low and two different
  violations could share a fingerprint, which let a new one pass a baseline.
- fix: a Soda scan with errors, or a check without a verdict, fails the audit
  naming the check instead of reporting nothing.
- fix: a source file ESLint cannot parse fails the Drizzle and Kysely lint,
  naming the file and line, and both read `.jsx`, `.cjs` and `.cts` files.
- fix: `BDB601` leaves out the indexes that enforce a unique constraint.
- fix: `BDB403` asks SQLite for the primary key instead of searching the
  `CREATE` text, where a comment or a default could hold the words.
- fix: `BDB913` no longer judges a node that a `LIMIT` or a semi join stopped
  before its last row.
- fix: `perf snapshot` keeps the window mean of a statement nobody called since
  the previous snapshot.
- fix: `--project` accepts a relative directory.
- fix: `baseline update` and `baseline check --check-stale` keep the `BDB406`
  entries when the query database is not available.
- fix: `BDB802` and `BDB805` read the `limit`, the `range` or the unique key
  that a later statement adds to the query, `BDB801` accepts a `head: true`
  count, and a chain with `.schema()` is looked up in that schema and not in
  `public`.
- fix: `BDB804` ignores `Array.from`, `Buffer.from` and a query that runs once
  in the header of the loop.
- fix: a `typescript` without a compiler API (7) stops with the package to
  install instead of a `TypeError`. The peer range is `>=5.0.0 <7`.
- fix: a Kysely migration that inserts `new Date()` or `randomUUID()` is no
  longer reported as edited on every run.
- fix: what a Kysely migration prints no longer breaks the compiler's JSON.
- fix: `BDB320/float-money` reads `alter column ... type`.
- fix: `BDB330` reports a nullable column declared as non-null when the root
  `tsconfig.json` does not set `strict`.
- fix: `BDB310/dynamic-raw-sql` does not trust a literal object or array that a
  later statement changes, nor an empty one.

## 0.9.1

### Patch Changes

- fix: `init` upgrades the workflow that 0.6.1 to 0.9.0 wrote. It took an
  untouched one for a local edit and asked for `--force`.
- The workflow uses setup-node v7.2.0.

## 0.9.0

### Minor Changes

- feat: `BDB004` judges the effective policy. It tracks each policy by table and
  name across the ordered migrations, applies `alter policy ... using` /
  `with check`, `rename to` and `drop policy`, and reports a bare `auth.uid()`
  or `auth.jwt()` only where the final expression still holds one, on the
  statement that last set it. A `create policy` later fixed by an `alter policy`
  is no longer a permanent false positive. Findings still reported keep their
  message, subject and fingerprint, so baselines stay valid.

- feat: `supabase.appliedThrough` (optional) is the version of the last
  migration applied to production. squawk (`BDB100`) runs only on later files,
  and is not invoked when none is later; the static rules, `indexedColumns` and
  `postgrest` still see every file. It must be a string of digits, else a
  configuration error. `init` does not write it.

## 0.8.1

- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

## 0.8.0

### Minor Changes

- feat: a `disable` entry on a `BDB330/` code accepts a `subject` (a table, or
  `table.column`) and then drops only that finding. A `varchar` with a `CHECK`
  declared as a literal union always reads back as `string` from
  `kysely-codegen`, and the only escape hatch was disabling the whole rule. A
  `subject` on any other code is a configuration error. The README no longer
  suggests a `CHECK` or the baseline for that case.

- feat: `kysely.migrations.queryResponses` declares the rows the compile-only
  driver answers, so a migration that reads `information_schema` or a session
  setting before altering compiles its real path instead of failing
  `BDB320/migration-does-not-compile` on an empty result. Each entry has a
  `match` (a substring of the compiled SQL), `rows`, and optionally a
  `migration` name and a `step` (`up` or `down`); the first entry that applies
  wins. A query no entry matches still gets no rows, so the compiled SQL and the
  `.codeality-db-kysely.json` hashes of every other migration are unchanged.

## 0.7.0

### Minor Changes

- feat: `--json` output of `check`, `audit`, `gate`, `perf diff` and
  `perf bench` adds `diagnostics`, the shape shared by the codeality gates, each
  with a fixed `rerun` command that never embeds a path or a database URL.

### Patch Changes

- fix: the baseline counts occurrences. Each fingerprint is recorded as often as
  it was reported, but the check compared membership, so a baselined violation
  that started occurring more often passed as known. Every occurrence beyond the
  recorded count is now new, and every fixed occurrence is reported as resolved.

- **Breaking:** the warning severity is gone. Every finding is an `error`,
  `Severity` is `'error'` alone, and `--json` reports `"severity": "error"` on
  every finding. The codes that warned before (`BDB001`-`BDB005`, prisma-lint,
  the Kysely migration rules `migration-without-down`, `native-enum` and
  `float-money`, `BDB403`-`BDB406`, `BDB601`, `BDB602`, `BDB801`-`BDB805`,
  `BDB902`-`BDB904`, `BDB913`), squawk warnings, Supabase advisor `WARN` and
  `INFO` entries and Soda checks that warned now say so. Every finding already
  failed the gate, so exit codes do not change, and the fingerprint never
  carried the severity, so a baseline stays valid; a consumer that filtered
  findings by severity sees them all. A finding kept on purpose goes in the
  baseline or under `disable` with a written reason.

## 0.6.1

### Patch Changes

- The workflow `init` writes pins `actions/checkout` v7, `actions/setup-node` v7
  and `pnpm/action-setup` v6.1.0. A project still on the workflow shipped from
  0.2.1 to 0.6.0 is upgraded in place without `--force`, like the 0.1.0 one.

## 0.6.0

- `audit --db-url` checks Kysely type drift (`BDB330`) when the new
  `kysely.databaseType` (`"<path>#<export>"`, export `Database` by default)
  names the hand-written `Database` type: `kysely-codegen` introspects the live
  database, and the project's own TypeScript checks table by table and column by
  column that every column's SELECT type fits the declared one. Five codes:
  `table-missing-in-type`, `table-missing-in-database`,
  `column-missing-in-type`, `column-missing-in-database`, `column-type-drift`.
  `kysely.databaseTypeIgnores` lists tables kept out of the type on purpose,
  such as an auth library's.

## 0.5.1

- Kysely migrations load through the project's `tsconfig.json` path aliases
  (`compilerOptions.paths`, `extends` and `baseUrl` honoured): a migrations
  module importing `@/db/migrations/...` no longer makes `check` and
  `init --apply` exit 3 with `Cannot find module`.
- With more than one Kysely dialect configured, squawk's PostgreSQL-only type
  advice (`prefer-text-field`, `ban-char-field`, `prefer-timestamp-tz`,
  `prefer-bigint-over-int`) is excluded, since a portable schema cannot follow
  it. `prefer-robust-stmts` stays on.
- `BDB310/dynamic-raw-sql` accepts the variable of a `for...of` over a literal
  array (or a `const` bound to one), an element destructured from a `const`
  literal tuple, and a template (or a `const` bound to one) built only from such
  values. The files the project's `tsconfig.json` includes are now linted with
  type information, so a value typed as a literal or a union of literals (an
  imported `as const` array, say) passes too; other files keep the syntactic
  checks.
- `init` proposes and `init --check` requires the CI workflow, which passes
  `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`, only in a Supabase project
  (one with a `supabase/` directory).
- `init` writes the `dialects` it inferred from the installed drivers into the
  proposed `kysely.migrations` block.

## 0.5.0

- Kysely support, additive (`schemaVersion` stays 2). A `kysely` section
  (`roots`, `objectNames` default `["db", "trx"]`, optional `migrations` with
  `module` or `folder`, `export`, `dialects`, `moneyColumns`) is proposed by
  `init` when `kysely` is a dependency.
- `BDB310/update-without-where`, `BDB310/delete-without-where` and
  `BDB310/dynamic-raw-sql`: ESLint rules of this package, run over
  `kysely.roots` from `assets/kysely-eslint.config.mjs` like the Drizzle ones.
- Kysely migrations are compiled per dialect with a compile-only Kysely (the
  project's own, through `jiti`, now a dependency): squawk on the PostgreSQL
  SQL, the SQLite SQL applied with `sqlite3` and checked with `BDB401`-`BDB403`,
  and the `BDB320` rules `migration-without-down`, `migration-order`,
  `migration-edited`, `native-enum`, `float-money` (opt-in),
  `inline-references`, `migration-fails-on-sqlite` and
  `migration-does-not-compile`.
- `baseline create|update` record `.codeality-db-kysely.json`; an edited
  released migration is refused unless named with `--accept-edit`.

- `perf snapshot` taken over an earlier snapshot records each statement's window
  mean between the two (`windowMeanMs`, additive; `schemaVersion` stays 1), and
  `perf diff` and the gate's `perf` stage compare against it instead of the
  cumulative mean since the stats reset, which flagged production drift as a
  regression. A snapshot without it keeps the cumulative comparison.

## 0.4.0

- `sqlite.queries.exclude` takes root-relative globs of query files to leave
  out.
- With a database configured, a `BDB404` whose statement plans without a scan is
  dropped, and `BDB406` skips an `UPDATE` or `DELETE` with no `WHERE`, which
  scans the table by design.
- `init`, `perf bench --record` and `perf snapshot` run the project's own
  `prettier --write` over the files they write, so a pre-commit running
  `prettier --check` accepts them.

## 0.3.0

- `sqlite.queries` (`paths`, optional `database`, `minRows` default 10000):
  `check` and `gate` read a SQLite project's `.sql` query files. `BDB404` flags
  an optional-parameter guard (`?1 IS NULL OR ...`), `BDB405` comma-list
  membership through `instr()`, and `BDB406` a full table or index scan of a
  table of at least `minRows` rows in the `EXPLAIN QUERY PLAN` of each
  statement, planned with its parameters unbound against `database`. A missing
  or unreadable database skips `BDB406` with one line on stderr; a statement
  `sqlite3` cannot plan is skipped. Additive: `schemaVersion` is unchanged.

## 0.2.1

- `init` proposes a PostgREST root only when it holds a TypeScript source; an
  empty or untracked directory such as a local `supabase/functions` no longer
  ends up in the configuration and fails CI.

## 0.2.0

- Strict mode: no `info` severity, every finding fails the gate unless the
  baseline or a `disable` entry with a written `reason` covers it.
  `schemaVersion: 2`; a version 1 file still works and `init --apply` upgrades
  it.
- `BDB801`-`BDB805`: rules on the PostgREST query chains in `.ts`/`.tsx` sources
  under `postgrest.roots`.
- `perf snapshot`, `perf diff` and `perf bench`: `pg_stat_statements` and table
  statistics with an improvement report and `BDB901`-`BDB904`; the project's own
  bench queries under `EXPLAIN ANALYZE` with `BDB911`-`BDB913`. The `perf` gate
  stage runs them when `perf.inGate` is true and a target resolves.
- The live connection is `psql` with a session-level read-only `SET`: the
  Supabase pooler ignores `PGOPTIONS`. A bench statement runs as a PL/pgSQL
  cursor inside a `DO` block, one statement only and always rolled back; a
  transaction pooler (port 6543) is refused; a `--db-url` password travels only
  through `PGPASSWORD`.
- `typescript` is loaded only when `postgrest` is configured; without it the
  other commands run, and the PostgREST rules exit 3 asking for it.
- `init` upgrades the workflow file of an earlier release, recognised by its
  SHA-256, instead of reporting it as a conflict.
- Validated against verticagtm and pxpn; see `docs/validation-2026-09.md`.

## 0.1.0

- Initial release: `init`, `check`, `audit`, `gate`, `baseline`.
- Validated against thirteen repositories; see `docs/validation-2026-09.md`.
