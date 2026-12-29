# Changelog

## Unreleased

- A `.codeality-db-baseline.json` that is not valid JSON is a configuration
  error (exit 2) that names the file.
- Tested against `prisma-lint` 0.14.1, which moves to zod 4 and needs Node
  22.17. 0.13 brings the zod 3 of GHSA-mrhx-c7xc-m3w5: upgrade it in your
  project to leave that advisory behind.
- `BDB913` no longer judges the outer side of a hash join whose inner side
  returned no row: PostgreSQL stops after one outer row, and a right estimate
  was reported as off.

### Action required

`perf` now reads the statements of `authenticated` and `anon` too: PostgREST
runs each request as one of them, so API queries were missing from every
snapshot. Run `codeality-db perf snapshot` again. A config that lists
`perf.roles`, as the one `init` writes does, keeps its list: add the two roles
to it.

Run `check` after upgrading, and `codeality-db audit` if you use it. Fix the new
findings you did not know, then run `codeality-db baseline update` once to
record the rest and drop the entries that no longer apply.

New findings:

- `BDB340/migration-journal-order` reports a new Drizzle migration dated no
  later than the newest one on the release branch: the migrator would skip it.
  Remove it and generate it again.
- `BDB001` to `BDB005` read more of the migrations: `do` blocks, statements
  after a nested block comment, quoted names that differ only in case, tables
  with only restrictive policies (`BDB002`) and `(select auth.uid() = owner)`
  (`BDB004`). Fix them in a new migration.
- `BDB801` to `BDB805` read more queries: filters added in a later statement,
  queries started from a variable that holds a bare `.from('x')`, tables with a
  mixed-case name, reads whose only limit names a referenced table, and reads
  bounded only by a partial unique index.
- `BDB300` reports a Drizzle `delete` or `update` without `.where()` that a read
  such as `options.where` before it used to hide. Add the `.where()`, or an
  ESLint directive with a reason for a deliberate whole-table write.
- `BDB310/dynamic-raw-sql` reports a value that has a literal type only through
  a cast. Compare it with a fixed list instead.
- `BDB320/migration-fails-on-sqlite` reports a boolean, `Date`, array or object
  passed as a query parameter, because better-sqlite3 throws on it. Insert 1 or
  0 and a date string. If the migration is released and runs with another
  driver, record it in the baseline.
- `BDB320/float-money` reads raw SQL with unquoted names and
  `alter column ... type`. `BDB320/migration-order` compares names by code unit,
  as Kysely's migrator does, so `202601051200_orders` after a released
  `20260105_users` is now reported.
- `BDB330/column-type-drift` reports nullable columns, and `interval` and
  `bytea` columns, whose declared type is wrong and used to pass.
- `BDB100` can report `ban-concurrent-index-creation-in-transaction`, and
  `transaction-nesting` for a migration that writes its own `begin` and
  `commit`. Remove those two lines, or record a migration that is already
  applied in the baseline.
- `BDB404` and `BDB406` report scans they missed: through a view, `main.<table>`
  or `[table]`, in a `UNION` whose arms share an alias, and of a large table
  read by a subquery or joined in an `UPDATE` or `DELETE` with no `WHERE`.
- The audit reports the INFO advisors of a Supabase project, such as
  `BDB500/no_primary_key`, `BDB500/unindexed_foreign_keys` and
  `BDB500/rls_enabled_no_policy`. Audit findings cannot go in the baseline: fix
  them, or add a `disable` entry with the code and a reason. An entry for
  `BDB002` does not cover `BDB500/rls_enabled_no_policy`.

New fingerprints, so a finding the baseline already holds is reported once more:

- Every `BDB200`, `BDB300` and `BDB310` finding, and most `BDB100` ones. Two
  different problems could share the old fingerprint, so check that the list
  holds none you did not know.
- `BDB402` findings of `WITHOUT ROWID` tables, which all shared one per parent
  table. Check the rows they name.
- All migration findings when `supabase.migrations` ends in a slash or starts
  with `./`.

Runs that now stop instead of passing without a verdict:

- Exit 3: a source file ESLint cannot parse; a Soda check that could not be
  evaluated, or a scan that evaluated none (correct `checks.yml`, or remove
  `audit.soda`); squawk failing on a migration that is not valid UTF-8, a
  mistake in `.squawk.toml`, or `excluded_paths` that leave no file. Once squawk
  runs again, hazards in the other migrations may appear.
- Exit 3: the gate in a Supabase project that has `SUPABASE_ACCESS_TOKEN` set
  and is not linked. Run `codeality-db init --apply` to get the workflow that
  links the project and set the repository variable `SUPABASE_PROJECT_ID`, or
  set `audit.inGate` to `false`. The perf stage does the same with
  `SUPABASE_DB_PASSWORD`.
- Exit 2: a key that a section of `codeality-db.json` does not know. Correct or
  remove the key the message names.
- Exit 2: `perf snapshot`, `perf diff` and the gate's `perf` stage when
  PostgreSQL hides the statements of a role in `perf.roles`. Run
  `grant pg_read_all_stats to <connecting role>`; `perf bench` does not need it.
- `check` and `baseline update` stop on a released Kysely migration that was
  deleted or renamed. Restore it, or accept it with
  `codeality-db baseline update --accept-edit <name>`. The hash of a migration
  that inserts generated values changes once; accept it the same way.
- Soda follows the `sslmode` and `sslrootcert` of a postgres `--db-url`, so a
  scan with `sslmode=require` or stricter is refused by a server without TLS.

Other steps:

- Take a new `perf snapshot`: `BDB902` and `BDB904` now read statements that
  start with a comment or a parenthesis, such as the ones sqlc sends, and one
  the old snapshot does not hold is judged on everything since the last
  statistics reset.
- `init` does not change an existing `prisma`, `drizzle` or `postgrest` section,
  and an earlier one left some stacks out without a word. If your Prisma schema
  is a folder, your Drizzle configuration is `drizzle.config.json`, or your
  Supabase queries live in `server/`, `lib/` or `db/`, check that
  `codeality-db.json` names them. The upgrade of a `schemaVersion: 1` file
  proposes the wider `postgrest.roots`.
- If an earlier `init` wrote `.github/workflows/db-quality.yml` inside a
  workspace package, delete it: GitHub never ran it. Add a job at the repository
  root that runs `codeality-db gate` in that package.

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
  project, so the audit and perf stages run in CI. It uses the package manager
  whose lockfile the project has: pnpm, npm, Yarn or Bun. An untouched earlier
  workflow is upgraded.

### Patch Changes

Static rules on Supabase migrations:

- fix: `BDB001` to `BDB005` read the static statements inside a `do` block, so a
  table protected there no longer gives `BDB002` or `BDB003`. A drop inside an
  `if`, a loop or an exception handler does not count, because it may not run.
- fix: `BDB001` to `BDB005` keep the case of quoted names, so `"Orders"` and
  `orders` are two tables, and follow a migration's own `set search_path`, so a
  table created in `private` that way is not reported as a `public` one.
- fix: block comments nest, as in PostgreSQL. A policy inside a nested comment
  is no longer reported, and the statements after it are read.
- fix: a dollar-quote tag with digits (`$fn1$`) and an escaped quote in an
  `E'...'` string no longer break the split into statements.
- fix: `BDB001` reports `using ((true))` and does not report a restrictive
  policy.
- fix: `BDB002` reads a policy whose quoted name contains `on`, and does not
  count restrictive policies, because they grant nothing.
- fix: `BDB003` leaves temporary tables out and reads
  `enable row level security` among several actions.
- fix: `BDB004` accepts an auth call anywhere inside a `(select ...)` that reads
  no table and no column, such as `(select (auth.jwt() ->> 'org_id')::uuid)`,
  also across several lines, and reads the quoted `"auth"."uid"()` that
  `supabase db dump` writes.
- fix: `BDB005` reads the options of a function and not its body, and the quoted
  `SET "search_path"` a dump writes. It matches functions by argument types
  only, so another argument name or spelling (`float`, `double precision`) no
  longer keeps a fixed or dropped function in the report.
- fix: `BDB100` names the line and the statement squawk reported. squawk counts
  lines from 0, so each finding sat one line too low.
- fix: `BDB100` judges each migration as one transaction, so it no longer
  reports a constraint added to a table the same migration creates.
  `prefer-robust-stmts` stays on for Kysely migrations.
- fix: `check` fails with squawk's message when squawk exits without a report,
  which used to count as zero findings for every migration.
- fix: `supabase.migrations` may end in a slash or start with `./`. A new
  migration hazard used to pass the baseline with those spellings.

PostgREST rules:

- fix: `BDB802`, `BDB803` and `BDB805` read what a later statement adds to the
  query, and a chain with `.schema()` is looked up in that schema and not in
  `public`.
- fix: `BDB802` accepts `eq` or `in` on every column of a primary or unique key
  as a bound, and no longer takes one column of a composite key for a unique
  match. A partial unique index counts only when the query also filters a column
  its condition names.
- fix: `BDB802` and `BDB805` no longer count a `limit` or `range` with
  `referencedTable` or `foreignTable` as a bound: it caps only the embedded
  rows.
- fix: `BDB803` no longer reports a filter that an index serves together with
  the filters beside it, reads `using "btree"`, and reads inline keys on a
  column whose type, default or check has a comma or parentheses.
- fix: `BDB802` and `BDB803` match a table with a mixed-case name, such as
  `"Users"`, and no longer judge a table the migrations only index or alter.
- fix: `BDB801` accepts a `head: true` count.
- fix: `BDB804` ignores `Array.from`, `Buffer.from` and a query that runs once
  in the header of the loop.
- fix: a `typescript` without a compiler API (7) stops with the package to
  install instead of a `TypeError`. The peer range is `>=5.0.0 <7`.

Prisma, Drizzle and Kysely:

- fix: `BDB200/require-field-index` accepts a relation whose fields are the
  first columns of an `@@id`, `@@unique` or `@@index`.
- fix: `BDB300` accepts a `.where()` anywhere later in the same chain, so
  `update().set().from().where()` and `delete().returning().where()` are no
  longer reported.
- fix: `BDB200`, `BDB300` and `BDB310` fingerprints include the model or the
  code reported, so a new problem no longer passes the baseline because the same
  file already held one with the same message.
- fix: a source file ESLint cannot parse fails the Drizzle and Kysely lint,
  naming the file and line, and both read `.jsx`, `.cjs` and `.cts` files.
- fix: `BDB310/dynamic-raw-sql` does not trust a literal object or array that a
  later statement changes, nor an empty one.
- fix: a Kysely migration that inserts `new Date()` or `randomUUID()`, or a
  value generated when its module loads, is no longer reported as edited on
  every run. For values generated on load in `.js` and `.mjs` files this needs
  Node 22.15 or later.
- fix: a file without `up()` in `kysely.migrations.folder`, such as a shared
  helper, is skipped with a notice on stderr, as Kysely's
  `FileMigrationProvider` does. It used to stop the gate with a configuration
  error.
- fix: SQLite receives raw Kysely statements that start with a `--` comment,
  large seed migrations, and bytes and bigint parameters as a blob and an
  integer. Valid migrations of these kinds were reported as failing, and a
  `sqlite3` that never started is now a tool error instead of a finding.
- fix: what a Kysely migration prints no longer breaks the compiler's JSON.
- fix: the Kysely type drift audit runs again: it installs the `typescript` that
  `kysely-codegen` requires but does not declare. Every run ended with "Cannot
  find module 'typescript'".
- fix: the Kysely type drift audit reads `Database` types built with `Record`,
  key remapping or Drizzle's `Kyselify`, and types that import a file whose name
  ends in `check.ts`. A finding on a column with no declaration of its own
  points at its table or at the exported type.
- fix: `BDB330` reports a nullable column declared as non-null when the root
  `tsconfig.json` does not set `strict`.

SQLite:

- fix: `BDB402` names the row of a `WITHOUT ROWID` table by its primary key and
  the foreign key it breaks, instead of `row null`, so a baselined row no longer
  hides another one.
- fix: `BDB403` asks SQLite for the primary key instead of searching the
  `CREATE` text, where a comment or a default could hold the words.
- fix: `BDB404` accepts an optional parameter in the condition of a `CASE`, in a
  `SET` list and in a `SELECT` list, where it hides no index.
- fix: `BDB404` is dropped only when the plan is known to scan no table. A scan
  through a view, or of a name that could not be resolved, used to count as no
  scan.
- fix: when `sqlite.queries.database` is configured but not available, `BDB404`
  is not judged either, because only the query plan can tell whether an index
  still serves the statement. `baseline update` and
  `baseline check --check-stale` keep the `BDB404` and `BDB406` entries of such
  a run.
- fix: `BDB406` accepts a read of one table that stops after its rows: a `LIMIT`
  with no filter, grouping, aggregate, `OFFSET` or sort, and a bare
  `SELECT EXISTS (SELECT 1 FROM t)`.
- fix: `BDB406` tells apart the tables and CTEs that share an alias in one
  statement, and no longer reports the table an `UPDATE` or `DELETE` writes when
  the only `WHERE` is inside a subquery.

Audit and Soda:

- fix: the audit asks the Supabase CLI for INFO advisors, which the CLI hides by
  default. An unused index is still reported once, as `BDB601`.
- fix: `BDB601` leaves out the indexes that enforce a unique constraint.
- fix: a failure of the Supabase CLI 3.8 shows its real cause and the CLI's
  suggestion, not only the deprecation notice.
- fix: a Soda scan with errors, a check without a verdict, or no evaluated check
  fails the audit, naming the check or the cause Soda logged, such as a wrong
  password or a missing table.
- fix: the `sslmode` and `sslrootcert` of a postgres `--db-url` reach Soda,
  which used to connect without TLS when the server had none.
- fix: `gate` says under the audit stage when the linked audit left out the
  configured Soda or Kysely type drift check. The stage still passes.

Performance:

- fix: `perf snapshot` keeps the window mean of a statement nobody called since
  the previous snapshot.
- fix: `perf.ignore` and the built-in list of platform statements match the
  whole statement, not only its first 200 characters. The snapshot still stores
  200 characters.
- fix: `perf` leaves the parameters of `--db-url` as given, so
  `options=-c%20search_path%3Dapp` works as it does in `psql`.
- fix: `BDB903` no longer judges the scans of a table's whole life after
  `pg_stat_statements` was reset, because that reset leaves the table counters
  alone.
- fix: `BDB912` counts the rows of one pass over a table, so a small lookup
  table that a nested loop scans many times is no longer reported as a big one.
- fix: `BDB913` no longer judges a node that a `LIMIT`, a semi join, a merge
  join or an `EXISTS` subquery stopped before its last row, nor the declared row
  count of a set-returning function.

`init`, the gate and the baseline:

- fix: `gate` shows `check` as skipped, with the reason, when no stack is
  configured, instead of `passed`. `check` says so on stderr and `init` says
  that it detected no stack; the exit codes do not change.
- fix: `init` detects a Prisma schema folder, the path `prisma.schema` in
  `package.json` names, and `drizzle.config.json`, and proposes `server`, `lib`
  and `db` as roots of the PostgREST rules when they hold TypeScript source.
- fix: `init` leaves out of the Drizzle and Kysely roots a folder that holds no
  JavaScript or TypeScript file; it made the next `check` stop with exit 3.
- fix: `init` leaves out of `sqlite.files` the databases git ignores, and names
  them. It passes over a folder it may not read, such as the volume of a
  database container, instead of stopping with exit 3.
- fix: `init` no longer writes the workflow into a workspace package's own
  `.github` folder. It says that the job belongs at the repository root.
- fix: `init` recognises its own workflow after the project's Prettier or a CRLF
  checkout changed its indentation or line ends, instead of reporting a
  conflict.
- fix: `init` accepts a `db:gate` script that runs `codeality-db gate` behind a
  known wrapper, such as `dotenv -- codeality-db gate`, or at the end of an `&&`
  chain, and leaves it alone, also with `--force`.
- fix: `baseline create` and `baseline update` pass the baseline and the Kysely
  hash file through the project's Prettier, so `prettier --check` accepts them
  as written.
- fix: `--project` accepts a relative directory, and through a symbolic link
  reports paths relative to the project.
- fix: a report over 64 KB reaches a pipe complete on macOS. The end was lost
  when the reader was slow, with nothing to say so.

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
- Validated against consumer-bk and consumer-be; see
  `docs/validation-2026-09.md`.

## 0.1.0

- Initial release: `init`, `check`, `audit`, `gate`, `baseline`.
- Validated against thirteen repositories; see `docs/validation-2026-09.md`.
