# codeality-go

Strict quality gate for Go modules. One command, `codeality-go gate`, runs seven
stages and fails on the first thing a reviewer would send back:

| Stage        | Tool                                 | Fails on                                                          |
| ------------ | ------------------------------------ | ----------------------------------------------------------------- |
| `format`     | `golangci-lint fmt --diff`           | a file gofumpt and gci would rewrite                              |
| `mod`        | `go mod tidy -diff`, `go mod verify` | an untidy `go.mod` or `go.sum`, a dependency that differs         |
| `lint`       | `golangci-lint run`                  | an issue under the strict `.golangci.yml` that `init` writes      |
| `structure`  | built in                             | a structural rule (below)                                         |
| `duplicates` | `jscpd`, through `npx`               | copy-pasted code over the threshold                               |
| `test`       | `go test -race -shuffle=on`          | a failing test, coverage under the floor, a suite over its budget |
| `audit`      | `govulncheck`                        | a known vulnerability the module calls                            |

A tool that is missing is exit 3, never a skipped stage.

## Install

```sh
go install github.com/syntopica/codeality/packages/codeality-go/cmd/codeality-go@latest
go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.15.0
go install golang.org/x/vuln/cmd/govulncheck@v1.10.0
```

Node is needed for the `duplicates` stage, which runs jscpd through `npx`.

The audit reports vulnerabilities in the standard library of the Go that runs
it. Keep a `toolchain` line in `go.mod` at a patched release: the generated CI
job installs the Go that `go.mod` names.

## Use

Run every command from the directory that holds `go.mod`.

```sh
codeality-go init --apply --ci   # write the configuration and the CI job
codeality-go gate                # every stage
codeality-go check               # the structural rules alone
```

- `init [--check] [--apply] [--force] [--ci] [--json]` prints what it would
  write and writes it under `--apply`. `codeality-go.yaml` is the module's own
  and is written once. `.golangci.yml` belongs to the tool down to its
  `# local overrides` line: what a module adds below that line is kept, and an
  edit above it is a conflict that only `--force` replaces. A `.golangci.yaml`,
  `.toml` or `.json` beside it is a conflict too, because golangci-lint reads it
  first: merge it into `.golangci.yml` and delete it. `--ci` adds the module's
  job to `.github/workflows/codeality.yml` at the repository root, leaving the
  jobs of other tools byte-identical. The job keys the Go cache from the
  module's `go.mod` and includes `go.sum` when present. `--check` writes
  nothing, also with `--apply`, and exits 2 on a conflict. A file that is
  missing is not one: it is listed as `create` and the exit code stays 0.
- `check [PATH...] [--format text|json] [--fail-fast]` runs the structural rules
  and fails on any finding. A path is a file or a directory of the module, in
  any spelling: `internal/api`, `./internal/...` or absolute. One with nothing
  to check in or below it exits 2. An existing Go file that the module leaves
  out is skipped with a note on stderr, so a hook can pass the files of a
  commit.
- `baseline create|update|check` records the lint, structure and duplicate
  findings a module already carries in `.codeality-go-baseline.json`; from then
  on the gate fails only on findings that are not recorded. Format, modules,
  tests and the audit have no baseline. While a file does not compile, excluded
  or not, `create` and `update` write nothing and exit 1: golangci-lint then
  reports nothing else.
- `gate [--fail-fast] [--json]` runs every stage.

Exit codes: 0 clean, 1 findings, 2 configuration error, 3 a tool is missing or
failed.

## Structural rules

| Code   | Name                        | Rule                                                                                    |
| ------ | --------------------------- | --------------------------------------------------------------------------------------- |
| BGO000 | `parse-error`               | The file parses.                                                                        |
| BGO001 | `one-exported-unit`         | A file holds one exported unit: a type with its constructor and methods, or a function. |
| BGO002 | `file-matches-unit`         | The file is named after its unit, in snake case. A `//go:build` file may add a suffix.  |
| BGO003 | `no-grab-bag-names`         | No `util`, `helpers`, `common`, `misc` and the like, as a package or a file.            |
| BGO004 | `max-file-lines`            | A file stays under 200 lines of code, a test file under 400.                            |
| BGO005 | `package-matches-directory` | A package is named after its directory.                                                 |
| BGO006 | `no-inline-sql`             | SQL lives in `.sql` files, not in string literals.                                      |
| BGO007 | `internal-by-default`       | A package sits under `internal/` unless it is declared public.                          |
| BGO008 | `helper-stays-local`        | An unexported helper used by a second file gets a file of its own.                      |
| BGO009 | `test-beside-unit`          | A `_test.go` file sits beside the file it tests.                                        |

Go gives a meaning to the end of some file names, so BGO002 joins the last word
to the one before it when that word is `test`, an operating system or an
architecture: `ABTest` goes in `abtest.go` and `RenderJS` in `renderjs.go`. A
unit called `Doc` goes in `doc_type.go` or `doc_function.go`, because `doc.go`
holds the package comment.

A file that no build includes is not read: one that requires the `ignore` build
tag, such as a generator script, or whose name starts with `_` or `.`.

There is no `//nolint` and no inline suppression: an exception is an entry in
`overrides` of `codeality-go.yaml`, with its paths, the codes it disables and
its reason. A code that is not in the table is a configuration error. BGO007 and
two of the three forms of BGO003 are about a directory: an override of the
directory or of any file in it covers them.

## Configuration

`codeality-go.yaml`, beside `go.mod`. Every key but `schema-version` is
optional, and an unknown key is a configuration error.

```yaml
schema-version: 1
exclude: []
generated: []
roles:
  data: []
public-packages: []
sql-globs: ['**/*.sql']
test-files: []
limits:
  max-file-lines: 200
  test-max-file-lines: 400
coverage-threshold: 80
coverage-exclude: ['cmd/**']
test-budget-seconds: 120
race: true
duplicates:
  min-tokens: 70
  threshold: 1
overrides:
  - paths: ['internal/legacy/**']
    disable: [BGO004]
    reason: Scheduled for removal.
```

`exclude` keeps files out of every stage: no finding is about them, and they do
not count for the coverage. Their tests still run, and the audit still follows
the calls into them. `generated` files, by these globs or by the standard "Code
generated ... DO NOT EDIT." header, are not checked for format, lint, structure
or duplicates.

`sql-globs` names the files that may hold SQL. Add a Go file, such as
`internal/store/queries.go`, and BGO006 leaves its string literals alone; keep
`'**/*.sql'` in the list.

`test-files` names the test files that are about no single file, such as
`'**/lease_flow_test.go'`: BGO009 leaves them alone. `main_test.go`,
`export_test.go`, `example_test.go`, `doc_test.go`, `bench_test.go`,
`fuzz_test.go` and `integration_test.go` need no entry.

A malformed glob, a `min-tokens` below 1 or a threshold outside 0 to 100 is a
configuration error. `threshold: 100` accepts any amount of duplicates, and
`test-budget-seconds: 0` sets no budget.

Coverage is counted over the whole module (`-coverpkg=./...`), so a package
tested through its callers is not at zero.
