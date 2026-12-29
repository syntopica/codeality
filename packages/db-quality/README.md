# @syntopica/db-quality

Database quality gate for the projects in this estate: lints Supabase
migrations, Prisma schemas, Drizzle and Kysely code, Kysely migrations and
SQLite files without a database, audits a live Supabase project, carries
existing debt in a baseline and runs everything as one gate with honest exit
codes. Brings to databases what `@syntopica/eslint-config`, `cargo-baseline` and
`codeality-py` bring to code.

- **Design spec:**
  [docs/superpowers/specs/2026-09-25-db-quality-design.md](https://github.com/syntopica/codeality/blob/main/docs/superpowers/specs/2026-09-25-db-quality-design.md)
- **Strict mode and performance design spec:**
  [docs/superpowers/specs/2026-09-25-db-quality-perf-design.md](https://github.com/syntopica/codeality/blob/main/docs/superpowers/specs/2026-09-25-db-quality-perf-design.md)

## Install

```bash
pnpm add -D @syntopica/db-quality squawk-cli prisma-lint eslint eslint-plugin-drizzle typescript-eslint
```

Install only the peers your stacks need: `squawk-cli` for Supabase migrations,
`prisma-lint` for Prisma, the three ESLint packages for Drizzle, `typescript`
for the PostgREST rules (`postgrest.roots`). Kysely needs `eslint` and
`typescript-eslint`, plus `squawk-cli` when its migrations target PostgreSQL;
`kysely` itself is the project's own dependency and is never installed by this
package. The Supabase CLI, `sqlite3`, `uvx` and `psql` are external executables;
`psql` is required by the `perf` commands and the gate's `perf` stage, and a
missing one fails with exit 3 rather than skipping silently.

## Usage

```bash
codeality-db init [--check|--apply|--force]   # codeality-db.json, db:gate script, CI workflow (Supabase)
codeality-db check [--json]                   # static findings, never writes
codeality-db audit --linked|--db-url <url>    # live Supabase advisors, inspect, Soda
codeality-db gate                             # check (or baseline check), the linked audit, then perf
codeality-db baseline create|update|check     # record and enforce the debt you carry
codeality-db perf snapshot|diff|bench [--db-url <url>] [--json] [--record]   # record, compare and benchmark the live database
```

`--project <dir>` before the command runs against another directory.

`init` leaves a `db:gate` script alone when it already runs `codeality-db gate`,
also behind a wrapper such as `dotenv --`.

With `--json`, `check`, `audit`, `gate`, `perf diff` and `perf bench` add a
`diagnostics` array beside their existing fields, in the shape every codeality
gate shares: `tool`, `rule`, `severity`, `location` (`path` and `line`; empty
for a finding about the live database), `message`, `fingerprint` and `rerun`.
`rerun` is a fixed command for the subcommand that produced the finding; it
never contains a path or a database URL. A run given `--db-url` reruns with
`--db-url "$DB_URL"`, so set `DB_URL` to the same target. `gate --json` also
carries each stage's diagnostics on the stage.

## Configuration

`codeality-db.json`, written by `init` from the stacks it detects. This example
is the **phase 4** configuration — see [Adoption in phases](#adoption-in-phases)
— with every section adopted and `perf.inGate: true`; `init` itself writes
`perf.inGate: false` and no `postgrest` section until `@supabase/supabase-js` is
a dependency.

`init` looks for `supabase/migrations`, the Prisma schema file or folder
(`prisma.schema` in `package.json`, `prisma/schema.prisma`, `prisma/schema/`),
`drizzle.config.{ts,js,mjs,json}`, `kysely` in `package.json` and SQLite files,
and proposes as `postgrest.roots` those of `src`, `app`, `server`, `lib`, `db`
and `supabase/functions` that hold TypeScript source. It does not search
workspace packages: run it in the package with `--project`. When it finds no
stack it says so.

```json
{
  "schemaVersion": 2,
  "supabase": { "migrations": "supabase/migrations" },
  "prisma": { "schema": "prisma/schema.prisma" },
  "drizzle": { "roots": ["src"], "objectNames": ["db", "tx"] },
  "kysely": {
    "roots": ["src"],
    "objectNames": ["db", "trx"],
    "migrations": {
      "module": "src/db/migrations/migrationList.ts",
      "export": "migrationList",
      "dialects": ["postgres", "mysql", "sqlite"]
    }
  },
  "sqlite": {
    "files": ["data/app.db"],
    "queries": {
      "paths": ["src/sql"],
      "exclude": ["src/sql/migrations/**"],
      "database": "~/dev/app-copy.db",
      "minRows": 10000
    }
  },
  "postgrest": { "roots": ["src", "app"] },
  "audit": { "inGate": true, "bloatThreshold": 5, "soda": "db-quality/soda" },
  "perf": {
    "inGate": true,
    "slowMs": 100,
    "regressionPercent": 20,
    "minCalls": 20,
    "seqScanRows": 10000,
    "benchDir": "db-quality/bench",
    "benchRuns": 5,
    "benchTimeoutMs": 60000,
    "roles": [
      "authenticator",
      "authenticated",
      "anon",
      "service_role",
      "postgres"
    ],
    "ignore": []
  },
  "disable": [
    {
      "code": "BDB100/prefer-bigint-over-int",
      "reason": "int keys are a deliberate choice, see ADR-0007"
    }
  ]
}
```

Every section is optional; with no stack section and no baseline the gate shows
`check` as `skipped-not-applicable`, because no rule ran. A key a section does
not know, such as `perf.ingate`, is a configuration error (exit 2) that names
it. `audit.soda` names a directory holding a Soda Core `checks.yml`; it runs
only with `--db-url`, because a linked project carries no database password.
`postgrest.roots` names the directories scanned for `.ts` and `.tsx` files. The
`perf` values above are the built-in defaults except `inGate`, which `init`
always writes as `false` — the gate measures nothing until a project reaches
phase 4. `sqlite.queries` is optional and never written by `init`; see
[SQLite query files](#sqlite-query-files). The `kysely` section is described
under [Kysely](#kysely).

Every file `codeality-db` writes (`codeality-db.json`, `package.json`, the bench
README, `.codeality-db-baseline.json`, `.codeality-db-kysely.json`,
`.codeality-db-bench.json`, `.codeality-db-perf.json`) is passed through the
project's own `prettier --write` afterwards, so a pre-commit that runs
`prettier --check` accepts it as written. The project's Prettier config and
`.prettierignore` decide the shape; without Prettier the files stay as written.

## Findings

Every finding is an error and fails the gate; there is no warning level. A
finding kept on purpose goes in the baseline or under `disable` with a written
reason.

| Code               | Source                      | What it means                                                                                                                                                   |
| ------------------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BDB001`           | permissive-policy           | a permissive policy in force uses `using (true)` or `with check (true)`                                                                                         |
| `BDB002`           | rls-enabled-no-policy       | RLS on, and the migrations leave no permissive policy: service role only                                                                                        |
| `BDB003`           | table-without-rls           | a `public` table the migrations leave without row level security                                                                                                |
| `BDB004`           | auth-uid-not-wrapped        | `auth.uid()` or `auth.jwt()` in a policy outside a `(select ...)` that reads no table and no column: evaluated per row                                          |
| `BDB005`           | definer-without-search-path | a `SECURITY DEFINER` function the migrations leave without `set search_path`                                                                                    |
| `BDB100/<rule>`    | squawk                      | migration lock and schema hazards, Supabase profile                                                                                                             |
| `BDB200/<rule>`    | prisma-lint                 | relation field that no index, `@@id` or `@@unique` starts with                                                                                                  |
| `BDB300/<rule>`    | eslint-plugin-drizzle       | `delete` or `update` with no `.where()` on its chain                                                                                                            |
| `BDB310/<rule>`    | Kysely ESLint rules         | `updateTable`/`deleteFrom` without `.where()`, dynamic raw SQL; see [Kysely](#kysely)                                                                           |
| `BDB320/<rule>`    | Kysely migrations           | migration rules on the compiled SQL; see [Kysely](#kysely)                                                                                                      |
| `BDB340/<rule>`    | Drizzle journal             | the order of the dates in `meta/_journal.json`                                                                                                                  |
| `BDB330/<rule>`    | Kysely type drift (audit)   | the live schema and the hand-written Kysely `Database` type disagree; see [Type drift](#type-drift)                                                             |
| `BDB401`-`BDB403`  | sqlite3                     | integrity, dangling foreign keys (`BDB402` names the row of a `WITHOUT ROWID` table by its primary key, values cut to 40 characters), table without primary key |
| `BDB404`-`BDB406`  | SQLite query files          | optional-parameter guard, comma-list `instr()`, full scan of a large table; see [SQLite query files](#sqlite-query-files)                                       |
| `BDB500/<name>`    | Supabase advisors           | splinter security and performance lints on the live project, INFO ones included; `unused_index` is left to `BDB601`                                             |
| `BDB601`, `BDB602` | Supabase inspect            | never-scanned index, table bloat over `audit.bloatThreshold`                                                                                                    |
| `BDB700/<check>`   | Soda Core                   | a failed or warned data check from `<audit.soda>/checks.yml`                                                                                                    |
| `BDB801`-`BDB805`  | PostgREST rules             | query-chain rules on `.ts`/`.tsx` under `postgrest.roots`; see [PostgREST rules](#postgrest-rules)                                                              |
| `BDB901`-`BDB904`  | perf diff                   | live regressions, slow queries, sequential scans, temp spill; see [Performance](#performance)                                                                   |
| `BDB911`-`BDB913`  | perf bench                  | bench query regressions, plan degradation, stale planner estimates; see [Performance](#performance)                                                             |

Disable a code for a project with an object naming the reason:

```json
"disable": [
  {
    "code": "BDB100/prefer-bigint-over-int",
    "reason": "int keys are a deliberate choice, see ADR-0007"
  }
]
```

That is the `schemaVersion: 2` shape. A `schemaVersion: 1` file still accepts
the old bare string form (`"disable": ["BDB100/prefer-bigint-over-int"]`); see
[Strict mode](#strict-mode).

## Drizzle journal

With `drizzle` configured, `check` compares every tracked or new
`meta/_journal.json` with the one on the release branch (`origin/HEAD`, else
`origin/main` or `origin/master`, as last fetched). Drizzle's migrator applies
only the entries dated after the last one applied, so a migration published with
an older `when` is skipped without an error. `BDB340/migration-journal-order`
reports a new entry whose `when` is not later than the newest released one, or
than the entry before it: remove that migration and generate it again, which
renumbers and dates it. Run it before publishing: once the entry is on the
release branch it counts as released. Without a release branch in the checkout,
as in a shallow CI clone, the check says on stderr that it was skipped.

## Strict mode

`schemaVersion: 2` removes the `info` severity, and every finding fails the gate
unless the baseline already records it or a `disable` entry names it with a
written reason. There is no `warn` severity either: every finding is an `error`,
whatever the configuration's `schemaVersion`. `BDB002` (RLS enabled, no policy)
and `BDB601` (an index that has never been scanned) were `info` before 0.2.0 and
now fail like every other finding. Their fingerprints did not change, so a
`BDB002` already carried in a baseline stays known.

`BDB601` leaves out the indexes that enforce a key, because nobody can drop
them: names ending in `_pkey` or `_key`, and every unique index the migrations
create. The Supabase report does not say which indexes are unique, so a unique
index created outside the migrations under another name is still reported.

A `schemaVersion: 1` file keeps working exactly as before: its `disable` entries
stay bare strings, and every command prints one line to stderr saying that
`codeality-db init --apply` will upgrade the file to `schemaVersion: 2` and give
each disabled rule a written reason. Under `schemaVersion: 2` a bare string
`disable` entry is a configuration error whose message shows the object form
instead. The strictness is opted into by bumping the schema version yourself;
installing 0.2.0 alone changes nothing for a `schemaVersion: 1` project.

## Kysely

A `kysely` section is proposed by `init` when `package.json` depends on
`kysely`: `roots` are the directories among `src`, `server`, `app`, `lib` and
`db` that hold a JavaScript or TypeScript file, `objectNames` defaults to
`["db", "trx"]`, and `migrations` is filled in only when exactly one
`migrations/index.ts` or `migrations/migrationList.ts` exists under the roots,
with the `dialects` the installed drivers imply written out; otherwise `init`
says it left it out. Additive: `schemaVersion` stays 2. `kysely.databaseType`
turns on the live [type drift](#type-drift) audit.

### Code rules

`check` runs ESLint over `kysely.roots` with a config shipped in this package
(`assets/kysely-eslint.config.mjs`), the same way as the Drizzle one: from the
project root, with `--no-config-lookup`, so the project's own ESLint setup is
neither read nor changed. The rules are this package's own; there is no plugin
to install.

| Code                          | Rule                 | What it proves                                                                                                                                                              |
| ----------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BDB310/update-without-where` | update-without-where | a chain rooted at `<objectName>.updateTable(...)` reaches `execute`, `executeTakeFirst` or `executeTakeFirstOrThrow` with no `where`, `whereRef`, `$if` or `$call` after it |
| `BDB310/delete-without-where` | delete-without-where | the same for `deleteFrom`                                                                                                                                                   |
| `BDB310/dynamic-raw-sql`      | dynamic-raw-sql      | `sql.raw`, `sql.lit`, `sql.id`, `sql.ref` or `sql.table` called with an argument that is not fixed in the source (see below)                                                |

A chain is recognised whether it is awaited, returned or written inside a `trx`
callback, and when the instance is reached as `this.db`. A chain split across
variables is not followed, and `$if` or `$call` counts as a guard because the
callback may add the `where`: each rule reports only what it can prove. `sql` is
matched by name.

`dynamic-raw-sql` accepts an argument fixed in the source: a literal; a `const`
bound to one; a member of a `const` object or array of literals; the variable of
`for (const t of ...)` over an array literal of literals or a `const` bound to
one; an element taken by destructuring a `const` literal tuple; and a template,
or a `const` bound to a template, whose every `${}` is one of these. The files
the project's `tsconfig.json` includes are linted with type information, so a
value TypeScript types as a literal or a union of literals passes too: an
element of an imported `as const` array, a `for...of` over one, a parameter
typed `'asc' | 'desc'`. A file outside the tsconfig, or a project without one,
gets the syntactic checks alone, which do not follow an import. A genuinely
dynamic `string` is always reported, and an `as` cast to a literal type does not
silence it, whether it is written in the argument or on the `const` the argument
names. A `sql` tagged template binds its `${}` values as parameters and is never
reported. A deliberate whole-table write or a validated identifier is suppressed
with a `disable` entry or an ESLint directive naming the rule and a reason.

### Migrations

With `kysely.migrations`, `check` loads the project's migrations and compiles
each one per dialect, without a database. `module` names a file whose `export`
(default `migrations`) is a `Record<string, Migration>`; a project using
`FileMigrationProvider` sets `"folder": "<dir>"` instead, and every file's
`up`/`down` (or its default export) is loaded in name order; a file that exports
no `up` is skipped, with a notice on stderr. `dialects` lists the engines the
project supports, any of `postgres`, `mysql`, `sqlite`; without it, the dialects
are inferred from the installed drivers (`pg`, `mysql2`, `better-sqlite3`), and
a project with none of them is a configuration error.

The migrations run in a separate Node process, through `jiti`, with the
project's own `kysely` and the path aliases (`compilerOptions.paths`, through
`extends`) of its `tsconfig.json`, so a migrations module may import
`@/db/migrations/...` as the application does: every `up` in order, then every
`down` in reverse, against a Kysely instance built from the dialect's real
adapter, introspector and query compiler and a driver that records each query
and returns no rows. A missing `kysely` exits 3. Then:

- **PostgreSQL**: each migration's SQL goes through squawk (`BDB100/<rule>`,
  reported on the migration) with `require-lock-timeout`,
  `require-statement-timeout` and `require-concurrent-index-creation` excluded.
  squawk runs with `--assume-in-transaction` here too. `prefer-robust-stmts`
  stays on, unlike under Supabase, and is judged in a second run without that
  option: on MySQL the same migrations run outside any transaction. When more
  than one dialect is configured, squawk's PostgreSQL-only type advice is
  excluded too: `prefer-text-field`, `ban-char-field`, `prefer-timestamp-tz` and
  `prefer-bigint-over-int`. A portable schema needs `varchar(n)` for an indexed
  or unique column on MySQL, so following them would make the migrations
  PostgreSQL-only.
- **SQLite**: the migrations are applied in order to a scratch database in a
  temporary directory with the `sqlite3` shell, one transaction per migration,
  then `BDB401`-`BDB403` run on the result. A statement SQLite refuses is
  `BDB320/migration-fails-on-sqlite`, naming the statement, and so is one with a
  parameter that better-sqlite3 cannot bind: a boolean, a `Date`, an array or an
  object.
- **MySQL/MariaDB**: no static linter exists; the SQL is hashed and checked by
  the rules below.

| Code                                | What it proves                                                                                                                                                                                                               |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BDB320/migration-without-down`     | a migration with no `down`                                                                                                                                                                                                   |
| `BDB320/migration-order`            | a name that does not sort after the one declared before it, or a new migration sorting before a released one, compared by code unit as Kysely's migrator does                                                                |
| `BDB320/migration-edited`           | a released migration whose compiled SQL no longer matches `.codeality-db-kysely.json`                                                                                                                                        |
| `BDB320/migration-missing`          | a migration recorded in `.codeality-db-kysely.json` that was deleted or renamed: Kysely's migrator refuses to run on a database that already ran it                                                                          |
| `BDB320/native-enum`                | `create type ... as enum` or an `enum(` column type, when more than one dialect is configured                                                                                                                                |
| `BDB320/float-money`                | with `"moneyColumns": true`: a column named `*amount*`, `*price*`, `*total*` or `*fee*` typed `real`, `float`, `double`, or `numeric`/`decimal` without a scale, when it is added or when its type is changed; quoted or not |
| `BDB320/inline-references`          | with `mysql` configured: a column-level `.references()` in a `create table` or `alter table`, which MySQL 8.4 parses and ignores; use `addForeignKeyConstraint()`                                                            |
| `BDB320/migration-fails-on-sqlite`  | SQLite refuses the compiled SQL, better-sqlite3 cannot bind a parameter, or the migration throws while compiling for SQLite                                                                                                  |
| `BDB320/migration-does-not-compile` | the migration throws while compiling for PostgreSQL or MySQL                                                                                                                                                                 |

The findings carry the path of the module (or the migration's file) and the line
that names the migration; the `subject` is the migration's name.

`.codeality-db-kysely.json` maps each released migration's name to a SHA-256 of
what it compiles to, per dialect, so reformatting the TypeScript never trips
`migration-edited` and changing what runs always does. `baseline create` and
`baseline update` write it alongside the baseline: a new migration is added, a
newly configured dialect is added to a released one, and an edited, deleted or
renamed migration is refused (exit 2) unless it is named with
`baseline update --accept-edit <name>[,<name>]`.

The migrations are compiled twice, the second time from freshly loaded modules
and with the clock moved forward. Loading `.js` and `.mjs` modules afresh needs
Node 22.15 or later. A query parameter that differs between the two
(`new Date()`, `randomUUID()`) is generated on each run, so the hash leaves its
value out. A value generated into the SQL text itself is not recognized and
still reads as an edit. What a migration prints is kept out of the report.

The capturing driver returns no rows unless `queryResponses` declares them. A
migration that checks schema metadata or a session setting before it alters
anything declares the rows it expects, per query and, when up and down need
different answers, per migration and step:

```json
"queryResponses": [
  {
    "match": "from information_schema.columns",
    "migration": "0068_mysql_legacy_instants",
    "step": "up",
    "rows": [{ "table_name": "event", "data_type": "timestamp" }]
  },
  { "match": "@@session.sql_mode", "rows": [{ "mode": "STRICT_TRANS_TABLES" }] }
]
```

`match` is a substring of the compiled SQL; `migration` and `step` (`up` or
`down`) narrow the entry; the first entry that applies wins, on every dialect.
The queries are still recorded and hashed, and a query no entry matches still
gets no rows, so declaring a response changes only the migrations whose queries
it answers. Limitation: a migration that branches on data it reads only has the
path its declared (or empty) rows lead to compiled, checked and hashed.

### Type drift

When `kysely.databaseType` is set, `codeality-db audit --db-url <url>`
introspects the live database with `kysely-codegen` and compares it, table by
table and column by column, against the hand-written `Database` type using the
TypeScript compiler API.

Configuration:

- `kysely.databaseType`: `"<root-relative module path>#<export name>"`, for
  example `"src/db/Database.ts#Database"`. Without `#`, the export name defaults
  to `Database`. Required to run this audit.
- `kysely.databaseTypeIgnores`: table names that exist in the live database on
  purpose but are deliberately absent from the hand-written type, for example
  tables owned by an auth library. Defaults to `[]`.
- `kysely.camelCase`: `true` for a project that uses Kysely's `CamelCasePlugin`,
  whose type says `createdAt` for the column `created_at`. The live names are
  then read in camelCase. Defaults to `false`.

Run it with `codeality-db audit --db-url <url>` against a database with every
migration applied, such as the one a CI job migrates before its tests. The first
run downloads `kysely-codegen@0.20.0`, the `kysely@0` and `typescript@5` it
needs, and the driver (`pg@8` or `mysql2@3`) through `npx`; the URL reaches it
only through the environment, never the command line. PostgreSQL is read from
the `public` schema. It only runs against a `--db-url` target whose scheme
`kysely-codegen` supports (`postgres`, `postgresql` or `mysql`); a linked target
or an unsupported scheme is reported as skipped, not as an error.

| Code                                | Reported when                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `BDB330/table-missing-in-type`      | a table exists in the database but not in the declared type, and is not in `databaseTypeIgnores` |
| `BDB330/table-missing-in-database`  | a table is declared in the type but does not exist in the database                               |
| `BDB330/column-missing-in-type`     | a column exists in the database but not on the declared table                                    |
| `BDB330/column-missing-in-database` | a column is declared on the table but does not exist in the database                             |
| `BDB330/column-type-drift`          | a shared column's live SELECT type is not assignable to the declared SELECT type                 |

A declared type narrower than the column is drift too: a `varchar` declared as a
union of string literals reads back as `string`, and a `CHECK` does not change
that, because `kysely-codegen` types the column from its data type alone. Make
the column an enum type, or, when the `CHECK` is the deliberate constraint,
disable the finding for that column only with a `subject` naming it:

```json
"disable": [
  {
    "code": "BDB330/column-type-drift",
    "subject": "membership.scope_type",
    "reason": "CHECK (scope_type IN ('platform', 'promoter', 'event')) enforces the literal union"
  }
]
```

A `subject` is the finding's table (`table-missing-*`) or `table.column` (the
other three rules), and is accepted on `BDB330/` codes only. Audit findings are
never carried in the baseline, so the baseline is not an option here.

Limitation: the live types are `kysely-codegen`'s defaults for the `pg` and
`mysql2` drivers (for example PostgreSQL `numeric` and `int8` read as `string`,
timestamps as `Date`). A project that installs custom type parsers on its driver
must declare the wider union itself; this audit only reads the database, it does
not know about parsers configured in application code.

## PostgREST rules

With a `postgrest.roots` section, `check` and `gate` walk every `.ts` and `.tsx`
file under those directories with the TypeScript compiler API and collect the
call chains rooted at `.from('<table>')` or `.rpc('<fn>')`:

| Code     | Rule                  | What it proves                                                                                                                                |
| -------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `BDB801` | select-star           | `.select('*')`, `.select()`, or a column list that contains `*`, without `head: true`                                                         |
| `BDB802` | unbounded-list        | a read with no `limit`, `range`, `single`, `maybeSingle`, `csv`, `head: true`, and no `eq` or `in` on every column of a primary or unique key |
| `BDB803` | filter-without-index  | a filter on a literal column that no index, primary key or unique constraint in the migrations serves, given the other filters of the query   |
| `BDB804` | query-in-loop         | a `.from(` or `.rpc(` chain awaited inside `for`, `for of`, `while`, or a `map`/`forEach`/`reduce`/`filter`/`flatMap` callback                |
| `BDB805` | exact-count-unbounded | `{ count: 'exact' }` with no `limit`, `range` or `head: true`                                                                                 |

Table knowledge for `BDB802` and `BDB803` comes from the same migration set the
`BDB00x` rules already read: the columns of every `create [unique] index`,
`primary key` and `unique` constraint still in place at the end of the set. An
index serves a filter on its leading column, and on a later column when `eq`,
`in` or `is` filters fix every column before it. A query that fixes a whole
unique key with `eq` or `in` is bounded, and its other filters need no index;
equality on one column of a composite key can still match many rows. A partial
unique index counts as unique only when the query also filters a column its
`where` names. A chain on a table the migrations never created — a view, a table
in another schema, a table they only index or alter — is exempt from `BDB802`
and `BDB803` rather than reported as a false positive, and a chain whose table
or column is not a string literal is exempt from every rule: each rule reports
only what it can prove. `.select('*')` inside `.rpc()` is not `BDB801`: a
function returns what it returns. A chain rooted at `<expr>.storage.from(...)`
(e.g. `supabase.storage.from('bucket')`) is a Supabase Storage call, not
PostgREST, and is skipped by every rule; a bucket reached through an aliased
variable is not recognized. The platform's own `from` (`Array.from`,
`Buffer.from`, a typed array) is not a query either. A chain with
`.schema('<name>')` is looked up in that schema.

A query built over several statements is read whole: a `limit`, a `range` or an
equality on a unique key that the same function adds later to the variable
(`q = q.limit(10)`) bounds it, inside a condition too, and `BDB803` judges the
filters added later. Each query started from a variable that holds a bare
`.from('x')` is judged on its own. A `limit` or `range` with `referencedTable`
or `foreignTable` caps only the embedded rows, so it does not bound the query.

The rules need a `typescript` with a compiler API, version 5 or 6. A project on
TypeScript 7 installs `"typescript": "npm:@typescript/typescript6@^6.0.2"` next
to the native compiler.

What these rules cannot see: a table or column name built from a variable
instead of a string literal, a filter reached through `.match()` rather than a
named method like `.eq()`, a filter added later to a variable that is assigned
another value, or whose name is declared again, in the same function, and
anything about a view or a table the migrations do not define — the index
knowledge `BDB802` and `BDB803` use comes only from `create table`,
`create index` and constraint statements.

## SQLite query files

An application that keeps its SQLite queries in `.sql` files (loaded with
`include_str!`, `readFileSync` or the like) can have `check` and `gate` read
them. `sqlite.queries.paths` names directories, relative to the project root,
walked recursively for `*.sql`; each file is split into statements, comments
removed, and only statements starting with `SELECT`, `WITH`, `UPDATE`, `DELETE`,
`INSERT` or `REPLACE` are considered. Findings carry the line of the match.
`sqlite.queries.exclude` takes root-relative globs of files to leave out, such
as one-shot data migrations that scan on purpose (`src/sql/migrations/**`).

| Code     | Rule                     | What it proves                                                                                                                                                                                                                                                                                                     |
| -------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `BDB404` | optional-parameter-guard | `?1 IS NULL OR ...` (or `... OR ?1 IS NULL`, with `?`, `?NNN`, `:name`, `@name`, `$name`): SQLite plans at prepare time, before the value is bound, so the guarded column's index is out of reach. A guard in the condition of a `CASE`, in a `SET` list or in a `SELECT` list filters nothing and is not reported |
| `BDB405` | comma-list-membership    | `instr(',' \|\| ?1 \|\| ',', ',' \|\| col \|\| ',')`: list membership no index can answer; bind a JSON array and use `col IN (SELECT value FROM json_each(?1))`                                                                                                                                                    |
| `BDB406` | full-scan                | with `sqlite.queries.database`, `EXPLAIN QUERY PLAN` shows `SCAN <table>` or `SCAN <table> USING [COVERING] INDEX` on a table of at least `minRows` rows                                                                                                                                                           |

`BDB405` needs nothing but the files, and neither does `BDB404` when no database
is configured. `BDB406` needs `sqlite.queries.database`: a SQLite file whose
schema matches the queries, usually a local copy of the application's store. It
is resolved against the project root; a leading `~/` is the home directory; an
absolute path is used as is. It is opened with `sqlite3 -readonly`. Every
statement is planned with its parameters left unbound, which is the plan the
application gets at prepare time; binding a literal would let SQLite fold a
`?1 IS NULL OR` guard away and show a plan the application never runs. A `SCAN`
of a CTE, a subquery, a constant row or a virtual table is not reported; an
alias is resolved to its table through the statement's `FROM`/`JOIN` and those
of the views it reads. A scan that could be of a CTE or of one of several tables
under the same alias is not reported. Neither is a read of one table that stops
after its rows: a `LIMIT` below `minRows` or bound to a parameter, with no
filter, grouping, aggregate, `OFFSET` or sort, or a bare
`SELECT EXISTS (SELECT 1 FROM t)`. Rows are counted once per table per run, the
default `minRows` is 10000, and there is at most one finding per file, table and
scan kind. When the same plan also sorts the rows in a temporary B-tree for
`ORDER BY`, the message says so.

With a database, `BDB404` is also checked against the plan: a guard beside a
filter that already seeks an index (`id = ?2 AND (?1 IS NULL OR ...)`) scans
nothing, so it is not reported. It stays reported when the plan scans a name
that cannot be resolved to a table.

An `UPDATE` or `DELETE` with no `WHERE` of its own writes the whole table by
definition, so the scan of that table is not reported as `BDB406`; a large table
its subquery or `FROM` scans is.

A statement `sqlite3` cannot plan is skipped rather than failed: a table the
application creates at run time, a module the shell lacks, syntax the shell
rejects. A function the application registers itself (`vexa_strip_digits`) does
not stop `EXPLAIN QUERY PLAN` in current shells, so those statements are still
planned. A configured database that does not exist or is not readable leaves
`BDB404` and `BDB406` unjudged, with one line on stderr naming the path, and
`BDB405` still runs, so a CI runner without the local copy stays green on what
it can check. `baseline update` keeps the `BDB404` and `BDB406` entries of such
a run, and `baseline check --check-stale` does not count them as resolved. A
scan that is intended (a batch job, a garbage collector) is carried in the
baseline or the rule is disabled with a reason.

## Performance

Three commands measure a live Supabase project, and the gate's `perf` stage runs
the last two of them when `perf.inGate` is `true`:

```bash
codeality-db perf snapshot                 # record pg_stat_statements and table stats
codeality-db perf diff                     # compare a fresh reading against the snapshot
codeality-db perf bench [--record]         # EXPLAIN ANALYZE the project's own bench queries
```

`perf snapshot` writes `.codeality-db-perf.json`: per-statement counters from
`pg_stat_statements`, for the roles named in `perf.roles` (default
`authenticator`, `authenticated`, `anon`, `service_role`, `postgres`; PostgREST
logs in as `authenticator` and runs each request as `anon` or `authenticated`,
which is the role the statement is recorded under), and per-table
`pg_stat_user_tables` counters, alongside the target's host name and the tool's
own version — never a password or a connection string. `pg_stat_statements`
counters are cumulative, and the `postgres` role cannot reset them on Supabase,
so `perf diff` reads that file, takes a fresh reading, and for every matched
statement computes the window since the snapshot: the delta in calls, total time
and temp blocks written, turned back into a window mean. A statement whose
counters fell below the snapshot, or whose stats-reset timestamp moved, had its
server-side counters reset and is windowed from its current absolute values
instead, the same as a statement that is new since the snapshot. A table is
windowed from its absolute values only when it is new or its own counters fell:
resetting `pg_stat_statements` does not touch them.

The window mean is judged against a **reference mean**. When `perf snapshot`
runs over an earlier snapshot, it records on each statement the mean of the
window between the two (`windowMeanMs`), and `perf diff` compares against that:
the recent past, not every slow week since the stats reset. A statement nobody
called between the two keeps the window mean it had. A first snapshot, a
statement new since the last one, or one whose counters reset has no recorded
window mean, and falls back to the cumulative mean since the reset. So refresh
the reference with `perf snapshot` twice before relying on BDB901: once to start
a window, once more after representative traffic to record it. The diff still
reads production-wide counters, so traffic unrelated to a commit can still move
a mean; that is why the gate's `perf` stage stays opt-in (`perf.inGate`).

Before the findings, `perf diff` prints an **improvement report**: every
statement whose window mean fell by `perf.regressionPercent` or more against its
snapshot mean, with both means, the call count, and the total time saved — the
answer to "did the change help", and never itself a finding. `--json` returns
`{ improvements, findings }`. Statements that are platform noise, not the
application, are excluded before any of this: `pg_sleep`, `pg_timezone_names`,
`pg_stat_statements` itself, PostgREST's schema-cache CTEs, the WAL replication
poll, `COPY` statements, and any statement whose whole text, comments included,
contains one of the plain substrings (not patterns) listed in `perf.ignore`,
which extends that built-in list rather than replacing it. The snapshot stores
only the first 200 characters of a statement.

`perf bench` runs each `.sql` file in `perf.benchDir` (default
`db-quality/bench`) as `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`: one warm-up
run, then `perf.benchRuns` runs — or the count from a leading `-- runs: N`
comment in the file — taking the median execution time. `perf bench --record`
writes `.codeality-db-bench.json`; `perf bench` without the flag compares the
current run against that record. A `.sql` file with no recorded entry yet is
still judged for `BDB913` (the estimate check needs only the current run, and
leaves out a node that a `LIMIT`, a semi join, a merge join, a hash join with an
empty inner side or an `EXISTS` subquery stopped before its last row, and the
declared row count of a set-returning function); `BDB911` and `BDB912` need a
recorded entry to compare against, so they never fire for a file that has none.
A statement that fails to run is an infrastructure error (exit 3) naming the
file.

A bench file is one statement; a file holding more than one is refused as a
configuration error. The server, not that check, is the boundary: the statement
reaches Postgres as a dollar-quoted literal opened as a PL/pgSQL cursor inside a
`DO` block, in a session that is read-only before it starts, and the plan comes
back through a session setting. A cursor over more than one statement is
refused, so nothing after the `EXPLAIN` ever runs; a write fails in the
read-only transaction; and the cursor runs in an inner block that is always
rolled back, which undoes what a read-only transaction does not stop:
`EXPLAIN ANALYZE` of `CREATE TABLE AS`, `SELECT INTO` or
`CREATE MATERIALIZED VIEW` writes even there.

Some side effects are outside any transaction and no read-only session stops
them: calls that leave the database through `dblink` or `pg_net`; for a role
with `REPLICATION`, a replication slot, which persists and retains WAL until it
is dropped; and, for a superuser, `COPY ... TO PROGRAM`, `lo_export`,
`pg_terminate_backend` and `pg_stat_statements_reset`. The strongest boundary is
a dedicated role that is not a superuser, has no `REPLICATION`, and can only
read; point `--db-url` at it for `perf`. For `perf snapshot` and `perf diff`
that role also needs `grant pg_read_all_stats to <role>`: without it PostgreSQL
hides the statements of the roles in `perf.roles`, and both commands stop with a
configuration error (exit 2). `perf bench` does not need it.

| Code     | Layer | Rule                                                                                                                                         |
| -------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `BDB901` | live  | query-regressed: mean time grew by `perf.regressionPercent` or more and by at least 5 ms, at least `perf.minCalls` calls, at least 5 ms mean |
| `BDB902` | live  | slow-query: mean time at or above `perf.slowMs`, at least `perf.minCalls` calls                                                              |
| `BDB903` | live  | seq-scan-table: a table with at least `perf.seqScanRows` live rows and more sequential than index scans in the window                        |
| `BDB904` | live  | temp-spill: a statement wrote temp blocks in the window, at least `perf.minCalls` calls: a sort or hash spilled to disk                      |
| `BDB911` | bench | bench-regressed: median grew by `perf.regressionPercent` or more and by at least 5 ms                                                        |
| `BDB912` | bench | bench-plan-degraded: a new sequential scan that reads at least `perf.seqScanRows` rows in one pass, or an index scan that became one         |
| `BDB913` | bench | bench-estimate-off: the planner's row estimate is off by a factor of 100 or more on a plan node with at least 1000 estimated or actual rows  |

Live and bench findings are never carried in `.codeality-db-baseline.json`: they
are measurements, and a measurement nobody likes is fixed at the source, not
recorded away. `disable` with a written reason is the escape hatch for a live or
bench rule that genuinely does not apply to a project.

### Connection

The live commands connect the same way the Supabase CLI itself does:
`--db-url <url>` wins; otherwise the linked project's pooler url in
`supabase/.temp/pooler-url` (written by `supabase link`) plus the password in
`SUPABASE_DB_PASSWORD` — the same variable the Supabase CLI reads. `gate` never
takes `--db-url`; its `perf` stage resolves only from the linked project, and
reports why it skipped when no password is available. Neither
`perf snapshot`/`diff`/`bench` nor the gate's `perf` stage runs without `psql`
on `PATH`: it is a required tool, and a missing one is an infrastructure failure
(exit 3), the same as a missing Supabase CLI.

Every session opens with `set default_transaction_read_only = on` and
`set statement_timeout = <ms>` as separate arguments before the query, sent
again before every call: a Supabase session pooler was measured, on 2026-09-25,
to ignore `PGOPTIONS` for this, so `PGOPTIONS` is never used. A transaction
pooler (port 6543, or `pgbouncer=true` in the url) is refused as a configuration
error: it can run each statement on a different backend, so the read-only
setting would not hold, and it would stay behind on a connection the application
shares. Use the session pooler (port 5432) or a direct connection.

The password reaches `psql` through `PGPASSWORD` only: a password in `--db-url`
is taken out of the url before `psql` sees its arguments, and `PGPASSWORD` is
left as it is when no password is given. A password `psql` echoes back in a
connection error is redacted to `***` before it reaches a finding or the
terminal.

## Adoption in phases

A family of findings exists only once its section is in the configuration file.
Each step that adds one can surface findings at once, so run `baseline update`
in the same change, as phase 1 does; phase 4 can fail the gate on its first run
if a regression already exists:

| phase | what the adopter does                                                                                               | what changes in the gate                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | `pnpm add -D @syntopica/db-quality`                                                                                 | Nothing. `schemaVersion: 1` is read as before, `postgrest` and `perf` are absent, so no new finding exists.                                                                          |
| 1     | `init --apply` (rewrites `disable`, adds `postgrest.roots` and `perf` with `inGate: false`), then `baseline update` | `check` gains `BDB8xx`; the baseline absorbs the existing ones, so the gate stays green and only new debt fails.                                                                     |
| 2     | `perf snapshot` after a deploy, `perf diff` after the next one                                                      | Nothing yet: `perf.inGate` is false. The improvement report and the `BDB9xx` findings are read by a person.                                                                          |
| 3     | Write bench queries, `perf bench --record`                                                                          | Nothing yet. The bench file is the reference.                                                                                                                                        |
| 4     | Set `perf.inGate: true`                                                                                             | The `perf` stage runs `diff` and `bench` in the gate; regressions fail it. Locally and in any CI that holds `SUPABASE_DB_PASSWORD`; elsewhere the stage is `skipped-not-applicable`. |

`codeality-db init` prints this table with the phase it detects and the next
step every time it runs, so the next move is never a guess; `--apply` prints the
same report after writing the plan.

## Baseline

`baseline create` records every current finding's fingerprint in
`.codeality-db-baseline.json`; from then on `gate` runs `baseline-check` and
fails only on findings the baseline does not carry. Fingerprints hash the code,
the path and the normalised statement, never the line number, so inserting a
migration above a known finding does not renew it.
`baseline check --check-stale` also fails on entries nothing reports any more,
so dead debt is not carried forever. The baseline covers `check` findings only:
`perf`'s live and bench findings are never recorded there — see
[Performance](#performance).

## Applied migrations: `supabase.appliedThrough`

A migration that already ran in production cannot be edited, so the squawk
findings on it (a lock, a table rewrite) are history: the hazard already
happened. Set `supabase.appliedThrough` to the version of the last migration
applied, the leading digits of its file name:

```json
"supabase": { "migrations": "supabase/migrations", "appliedThrough": "20261212130000" }
```

squawk (`BDB100`) then runs only on files whose version is strictly greater, and
not at all when none is. The static rules (`BDB001` to `BDB005`) and the
`indexedColumns` and `postgrest` inputs still read every file, because they
describe the schema the migrations produce. A stale value never hides a new
migration: new files carry later versions. The value must be a string of digits,
otherwise the configuration is rejected (exit 2). `init` does not write it; a
file name with no leading digits is always checked.

## The static rules judge the schema the migrations leave

An applied migration must not be edited, so `BDB001` to `BDB005` read the whole
ordered set and report only what is still true at its end, on the statement that
made it so:

- Policies (`BDB001`, `BDB002`, `BDB004`), by qualified table and name:
  `alter policy ... using (...)` and `... with check (...)` replace that
  expression, `rename to` renames, `drop policy [if exists]` removes. A policy
  created `as restrictive` grants nothing, so it is never `BDB001` and does not
  count for `BDB002`.
- Tables (`BDB002`, `BDB003`): `drop table`, `rename to`, `set schema`, and the
  last `enable` or `disable row level security`. Temporary tables are left out.
- Functions (`BDB005`), by name and argument types: `create or replace`,
  `alter function ... set search_path`, `reset search_path`,
  `security definer | invoker`, `rename to`, `set schema` and `drop function`.

The static statements inside a `do` block count like top-level ones. A drop
inside an `if`, a loop or an exception handler does not, because it may not run,
and SQL built with `execute` is not read. Unqualified names resolve against the
`search_path` the file has set so far, `public` when it sets none, and quoted
names keep their case.

## Squawk under Supabase

Supabase runs each migration inside one transaction with the CLI's own timeouts,
so four squawk rules describe a deployment model these projects do not have and
are excluded: `prefer-robust-stmts`, `require-lock-timeout`,
`require-statement-timeout`, `require-concurrent-index-creation`.

squawk runs with `--assume-in-transaction`, so a constraint on a table the same
migration creates is not reported, and `CONCURRENTLY` is
(`ban-concurrent-index-creation-in-transaction`), except in a file that holds
that one statement, which squawk skips. When squawk itself fails, on a file that
is not UTF-8 or a wrong `.squawk.toml`, `check` exits 3 with its message.

## The audit needs the owning account

`supabase db advisors --linked` answers 401 or 403 when the logged-in CLI
account has no privileges on the project. The gate reports that as
`failed-to-run` (exit 3), with the CLI's own message, rather than passing
silently.

The audit needs the project linked, and git ignores the folder that holds the
link, so a CI job has to link it. The workflow `init` writes installs the
dependencies with the package manager whose lockfile the project has (pnpm
without one), installs the Supabase CLI and runs `supabase link` before the gate
when the repository has:

- the secret `SUPABASE_ACCESS_TOKEN`, a token of an account that owns the
  project;
- the variable `SUPABASE_PROJECT_ID`, the project ref;
- the secret `SUPABASE_DB_PASSWORD`, only for `perf.inGate: true`.

GitHub runs only the workflows at the repository root, so in a workspace package
`init` writes none and says so. Add a job at the root that runs
`codeality-db gate` in the package's folder.

In a Supabase project that is not linked, the audit stage is `failed-to-run`
when `SUPABASE_ACCESS_TOKEN` is set. Without a token, as in a pull request from
a fork, it is `skipped-not-applicable` and says why. The perf stage does the
same with `SUPABASE_DB_PASSWORD`. Set `"audit": { "inGate": false }` to leave
the audit out of the gate.

With `--db-url`, the advisors and inspect run only when the host is a Supabase
one (`*.supabase.co` or `*.pooler.supabase.com`); any other Postgres gets the
Soda stage alone and a `supabase: skipped` notice. A non-Supabase URL with no
`audit.soda` configured is a configuration error (exit 2).

The gate audits the linked project, which carries no database password, so it
cannot run Soda or the Kysely type drift check; when one is configured, the
audit stage names it as skipped and still passes. Run
`codeality-db audit --db-url <url>` for those. Soda follows the `sslmode` and
`sslrootcert` of a postgres URL, and a scan that evaluated no checks is
`failed-to-run`.

## Exit codes

| Code | Meaning                                                         |
| ---- | --------------------------------------------------------------- |
| 0    | All blocking checks passed.                                     |
| 1    | Findings.                                                       |
| 2    | Invalid usage or invalid configuration.                         |
| 3    | Infrastructure failure: a required tool is missing or unusable. |

## License

MIT
