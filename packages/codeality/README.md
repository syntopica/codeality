# @syntopica/codeality

One CLI that checks the `@syntopica` code-quality baseline in a repository or a
whole workspace and says, per check, what is missing and how to fix it.

`doctor` reads files and asks registries for versions. It writes nothing and
executes no project code: ESLint configs are parsed, not loaded; hooks and
workflows are read, not run.

`create-baseline` and `baseline-estate` (in `@syntopica/create-baseline`) run on
this package's engine and keep their flags and output.

## Usage

```bash
pnpm dlx @syntopica/codeality doctor                 # the repository you are in
pnpm dlx @syntopica/codeality doctor apps/web        # one project of it
pnpm dlx @syntopica/codeality doctor --workspace ~/p # every repository below a root
pnpm dlx @syntopica/codeality explain gate:knip      # what a check verifies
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

## What it checks

Projects are found by manifest (`package.json`, `pyproject.toml`,
`pubspec.yaml`, `go.mod`, `Cargo.toml`, `Package.swift` or
`codeality-swift.yaml`); directories git ignores are skipped.
`codeality explain <id>` prints any check's description.

- **npm**: today's `create-baseline --check` tests, plus `npm:libraries`
  (declared range, lock, installed and registry versions), `npm:lockfile`
  (present, tracked, one manager, no specifier drift), `ci:trigger` and
  `ci:gates` (each gate reached by an automatic, enforcing CI step, traced
  through package scripts), `eslint:presets` and `eslint:overrides` (read
  statically from `eslint.config.*`) and `migration`.
- **python, dart, go, swift**: the `baseline-estate` checks, plus
  `tool:freshness` for the baseline tool each pins.
- **rust**: adoption (`baseline.toml`) and `tool:freshness` of the
  `cargo install` of cargo-baseline in CI.
- **repository**: `hooks` (pre-commit lints or formats, commit-msg runs
  commitlint, pre-push runs gitleaks; read from `lefthook.yml` or the installed
  hook).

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
its package's `migrations.json`. `doctor` evaluates every record between the
version stamped in `.baseline-versions.json` and the installed one on each run,
with a closed set of declarative predicates, so a migration stays a finding
until its result is visible in the repository (or a waiver of `migration:<id>`
confirms it was done by hand). `release:check` fails when an `Action required`
section has no record.
