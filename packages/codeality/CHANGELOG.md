# @syntopica/codeality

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
