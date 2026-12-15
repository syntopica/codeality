# @syntopica/codeality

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
