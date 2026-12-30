# Changelog

## Unreleased

### Action required

- A package in a folder called `vendor` below the module root is checked. Only
  the `vendor` folder of the module root holds dependencies.
- The findings about a folder and its package (BGO003 and BGO007) are reported
  when a generated file sorts first in it. They were lost before. Rename or move
  the package, list it in `public-packages`, or record it in the baseline.
- The `duplicates` stage no longer passes with nothing compared when a directory
  above the module has the name of an ignored one, such as `build`, `vendor` or
  `dist`: it now finds the clones it missed there. When jscpd compares no file
  of a module that has some to compare, the stage fails to run. Run
  `codeality-go gate`, and remove the clones or record them with
  `codeality-go baseline update`.
- `check` exits 2 for a path with nothing to check in or below it. A typo, or a
  spelling the tool did not understand, used to print "no findings" and exit 0.
  An existing Go file that the module leaves out, such as one under `testdata`
  or an `exclude` glob, is skipped with a note on stderr, so a hook can pass the
  files of a commit.
- `check` understands `./...`, `./internal/...`, `internal/` and absolute paths.
  They used to check nothing. A hook or script that uses one can now report the
  findings it missed.
- Files under `exclude` no longer count for the coverage. A module that kept its
  coverage up with them can fall under `coverage-threshold`: test the rest, or
  lower the threshold.
- `init` reports a conflict when the module has a `.golangci.yaml`,
  `.golangci.toml` or `.golangci.json`. golangci-lint reads any of them before
  `.golangci.yml`, so the file `init` wrote beside one was never used. `--force`
  does not write it either: merge the other file into `.golangci.yml` and delete
  it.
- BGO004 counts every line of code in a file with `//line` directives. Such a
  file could stay under the limit whatever its size.
- `BGO006` misses fewer statements: `INSERT OR IGNORE INTO`,
  `INSERT OR REPLACE INTO`, `INSERT IGNORE INTO`, `REPLACE INTO`,
  `CREATE UNIQUE INDEX`, `CREATE TEMP TABLE`, `CREATE OR REPLACE VIEW`,
  `CREATE MATERIALIZED VIEW`, `UPDATE users AS u SET`, `UPDATE ONLY`,
  `TRUNCATE TABLE`, and an uppercase query cut off where a table name is
  appended. Move what it now reports to a `.sql` file.
- `baseline create` and `baseline update` write nothing and exit 1 while a file
  does not compile. golangci-lint then reports only the compile error, which
  used to replace the recorded findings. The `lint` stage reports a compile
  error in a file under `exclude` too, because it hides the findings of the
  whole module. A `typecheck` or `BGO000` entry in a baseline no longer hides a
  finding: repair the file and run `codeality-go baseline update`.
- `duplicates.min-tokens` below 1, and a `coverage-threshold` or
  `duplicates.threshold` that is not a number from 0 to 100, are configuration
  errors. With `min-tokens: 0` the stage passed without comparing anything. To
  accept any amount of duplicates set `duplicates.threshold: 100`.
- A malformed glob in `codeality-go.yaml`, such as `lib/[`, is a configuration
  error that names the key and the pattern. It used to match nothing.
- `gate` and `init` exit 2 when they are given an argument, such as `./...` or a
  directory. They used to ignore it and work on the current module. Run them
  without one in the directory that holds `go.mod`.
- BGO002 knows every platform that Go reads in a file name. `foo_sparc.go`
  passed for `type FooSparc`, although Go leaves that file out of the build:
  rename it to `foosparc.go`.
- An unknown code under `overrides.disable`, such as `BGO999` or the name of a
  rule, is a configuration error. It used to be ignored. Correct the code or
  remove the entry.
- The gate exits 3 when a tool was killed or gave half an answer: golangci-lint
  without a list of issues or with an exit code that contradicts it, a partial
  diff in the `format` stage, a passing `go test` that left no cover profile.
  These could pass, and `baseline update` could then drop recorded findings. Run
  the tool the message names to see why it stops.

### Changes

- The `lint` stage waits when another golangci-lint runs on the machine. It
  failed to run after five seconds, for example in two gates started together.
- The `format` stage leaves out the files of a nested module, which its own gate
  checks.
- `check --format json` with paths counts only the files of those paths in
  `scanned_files`.
- A value built from typed constants of the same file has their type:
  `const All = Read | Write` beside `type Flag` is no longer a BGO001 finding.
- A finding below a `//line` directive is reported at its real line.
- The `format`, `lint` and `duplicates` stages leave out the files under
  `exclude` and the `generated` globs, as `check` does. `duplicates` also leaves
  out files with a "Code generated" header and nested modules.
- `init --ci` gives the second of two modules whose paths ask for one job id,
  such as `apps/a-b` and `apps/a/b`, the id with `-2`. It reported a conflict,
  and `--force` replaced the job of the first.
- `init --ci --force` replaces only the module's own job. It took the first key
  of that name, also one inside another job such as `matrix: go:`, and missed a
  key with a comment or quotes, which left two jobs of the same name.
- `init --ci` indents the job like the jobs already in the file. When it cannot
  add the job without breaking the workflow, it reports a conflict and writes
  nothing.
- The help of `init --check` says what it does: it exits 2 on a conflict, and a
  missing file is not one.
- A `codeality-go.yaml` that is empty or holds only comments gives the defaults
  instead of an EOF error.
- The generated CI job uses setup-node v7.2.0.
- The generated CI job names the exact release of each pinned action. `# v7` is
  a tag that moves, and zizmor reports the comment once it does.
- An operation on a typed value belongs to its type: `Flag(1) << iota` beside
  `type Flag uint8` is no longer a BGO001 finding.
- Files whose name starts with `_` or `.` are skipped, as the go command does.
  The lock link an editor leaves behind no longer stops the check.
- A generated file with CRLF line ends counts as generated.
- A file that requires the `ignore` build tag, such as a generator script, is
  not read.
- BGO002 accepts a suffix after the unit name in a file with a `//go:build`
  line, so `acquire_unix.go` and `acquire_other.go` may both declare `Acquire`.
  BGO001, BGO008 and BGO009 find the unit of such a file the same way.
- BGO007 no longer reports a `main` package or a folder with only tests.
- `BGO006` no longer reports English such as "Delete from favorites", "Select
  photo from gallery" or "create index: %w". A statement without uppercase
  keywords needs a second sign of SQL: a clause, a placeholder, a column type, a
  `snake_case` name or a closing semicolon.
- BGO002 proposes and accepts a name that Go builds for a unit that ends in
  `Test`, an operating system or an architecture: `abtest.go` for `ABTest`,
  `renderjs.go` for `RenderJS`. A unit called `Doc` goes in `doc_type.go`,
  `doc_function.go` or `doc_value.go`.
- BGO002 accepts `lease_linux.go` for a file that holds only methods of `Lease`.
- BGO002 proposes `ipv4_range.go` for `IPv4Range` and `oauth2_token.go` for
  `OAuth2Token`. The names it asked for before, `i_pv4_range.go` and
  `o_auth2_token.go`, still pass.
- A recorded finding about a directory or its package (BGO003, BGO007) stays
  known when a file is added, renamed or deleted there. Existing baselines stay
  valid. The next `baseline update` writes these entries in a form that an older
  version does not know, so update the version CI installs first.
- BGO005 accepts `package api` in `api/v2`, beside `package v2`.
- A `module` line in `go.mod` can have a comment behind the path, and the block
  form is read.
- A generated file that starts with a byte order mark counts as generated.
- A baseline write that fails leaves the old file as it was, and the message
  about an unusable baseline says how to leave it.
- The README and the `codeality-go.yaml` that `init` writes describe
  `test-files` and `sql-globs`, and the BGO009 message names `test-files`.
- An override of a finding about a directory (BGO003, BGO007) holds when it
  matches the directory or any file in it. It used to end when a file was added
  before the one it named.
- The `subject` of a finding is never cut inside a character.
- The `mod` stage names the modules that `go mod verify` found modified. Its
  other errors, such as a cache it cannot read, are exit 3 instead of a finding.
- `check` no longer slows down with the square of the number of files in a
  package. BGO008 and BGO009 on one of 6000 files take under a second instead
  of 12.

### Fixed

- `init --ci` adds its job to a CRLF workflow with CRLF line ends. The job came
  out with LF ones, which left the file mixed.

- `BGO` inline SQL detection reads a long string literal several times faster.
  Quoted `[...]` and `{...}` names, and the arguments inside a query, no longer
  span a second opening bracket.

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Go modules.
