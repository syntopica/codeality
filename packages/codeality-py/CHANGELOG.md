# Changelog

All notable changes to `syntopica-codeality-py` are documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Action required

- `test-audit` sees a sleep imported under another name (`import time as t`,
  `from time import sleep as pause`) and reads the `conftest.py` files above the
  tests. A run that passed can now report `real-sleep-in-tests`.
- `affected` follows a relative `importlib.import_module` name and
  `pytest.importorskip`. A commit hook that runs `affected` starts to run tests
  it did not select before, so a green commit can turn red.
- `source-roots` entries that do not exist, roots without a Python file, and a
  plain string where a list belongs (`source-roots`, `test-roots`,
  `sql-resource-globs`, `[audit] ignore-vulns`, `[[overrides]] paths`) now stop
  the check with exit 2. Before, they checked nothing and passed. Correct the
  key the message names.
- Without `coverage-threshold` the gate no longer passes `--cov-fail-under=0`,
  so the project's own `fail_under` applies and can fail a gate that was green.
- Packages named `build`, `dist`, `env` or `venv` below the project root,
  `typing.NamedTuple`, `namedtuple` and dotted `TypeAlias` declarations, and
  source roots hidden behind a `pythonpath` of test folders are checked now. Run
  `codeality-py baseline update` to record what they add.
- `BPY006` misses fewer statements: `INSERT OR IGNORE INTO`,
  `INSERT OR REPLACE INTO`, `INSERT IGNORE INTO`, `REPLACE INTO`,
  `CREATE UNIQUE INDEX`, `CREATE TEMP TABLE`, `CREATE OR REPLACE VIEW`,
  `CREATE MATERIALIZED VIEW`, `UPDATE users AS u SET`, `UPDATE ONLY`,
  `TRUNCATE TABLE`, and an uppercase query cut off where a table name is
  appended. Move what it now reports to a resource file, or run
  `codeality-py baseline update`.
- `codeality-py.toml` exits 2 naming the key where a value of the wrong type was
  converted or crashed before: `coverage-threshold = 79.9`, `true` or `"80"`, a
  negative `test-budget-seconds`, `schema-version = 1.0`, an `[[overrides]]`
  `reason` that is not a string, `respect-gitignore = "false"`, a line limit
  under 1, a number or a list in place of `[limits]`, `[audit]`, `[roles]`,
  `[affected]` or `[[overrides]]`, and a glob with a broken bracket such as
  `src/[`. Zero stays valid for the budget and the threshold.
- An inline `# codeality-py: ignore[...]` no longer covers `BPY001`, `BPY003`
  and `BPY004`, which judge the whole file. A warning names each one: write
  `# codeality-py: ignore-file[BPY001] reason: <why>` in its place.
- A suppression marker inside a string, or quoted in the middle of a comment, no
  longer silences a rule. Only a comment, or a part of one that starts with `#`,
  does.
- In a file with a form feed or another exotic line separator, a recorded
  `BPY005` or `BPY006` finding below it is identified by its own line now, not
  by a neighbour. It shows once as one new and one resolved: run
  `codeality-py baseline update`.
- `BPY001` and `BPY002` count declarations inside `try`, `with`, `for`, `while`,
  `match` and `elif` blocks at module level, nested ones included. A fallback
  such as `except ImportError: def loads(s)` for a name the `try` body imports
  is not counted. Move the units out, or run `codeality-py baseline update`.
- Without `source-roots`, a pytest `pythonpath` or a hatch wheel `packages` adds
  to `src` and the top-level packages instead of replacing them, so code that
  was never scanned is now linted, typed, checked and measured. Fix what it
  reports or run `codeality-py baseline update`. `init` wrote the narrow list
  into `codeality-py.toml`: check that its `source-roots` names all your code.
- `check` stops with exit 2 when the source roots hold no Python file, or when
  `[roles] excluded` leaves none, also when there are tests. Before, one test
  file was enough to pass. Point `source-roots` at your code. One empty source
  root among others and a test root that does not exist print a warning.
- `affected` and `test-audit` read the test files a bare `pytest` collects: what
  `testpaths` matches (globs, `pytest.ini`, `tox.ini` and `setup.cfg` included),
  or the whole project when it is not set or matches nothing. A commit hook that
  runs `affected` starts to run tests it called missing before, and `test-audit`
  can report sleeps in them.
- `init` no longer writes `import-package = "tests"` for a project of plain
  modules, and leaves the key out when a source file lies outside the packages
  it found. The gate then measures every source root. An existing
  `codeality-py.toml` is not rewritten: remove an `import-package` that names
  the tests or misses part of the code, because the gate passes on the rest.
- `init` omits the test roots from coverage when a source root contains them, so
  the tests no longer count as covered code and a green gate can turn red. An
  existing `[tool.coverage]` or `.coveragerc` is not changed: with
  `source-roots = ["."]` and no `import-package`, add `omit = ["tests/*"]` under
  `[tool.coverage.run]`.
- Without `source-roots`, a project with modules at its root, no `src` and no
  package is checked whole, also when a pytest `pythonpath` or a hatch wheel
  names a folder. Before, only that folder was read. Set `source-roots` to
  narrow it.
- `gate` no longer fails ruff on a test root that does not exist: it warns on
  stderr and runs the stages without it. If your test folder was renamed,
  correct `test-roots`, or its files are not linted.
- A `[!a]` class in a glob of `codeality-py.toml` negates, as in `.gitignore`.
  Before, `src/[!a].py` matched `src/a.py` or `src/!.py` only. A class no longer
  matches `/`. Check the globs that use one.

### Added

- `import-package` accepts a list, and the gate measures coverage of every
  package in it. Without the key it measures every source root, not the first.
- `check --format json` marks findings recorded in the baseline as `known`.

### Fixed

- `test-measure` no longer reports `setup-dominates` when fixture setup takes 50
  ms or less in the whole run.
- `test-audit` no longer counts an `asyncio.sleep` that a timeout or a cancel
  ends: only one awaited directly, or given to `asyncio.run` or
  `run_until_complete`, outside `asyncio.timeout` and `timeout_at`.
- A file nested too deeply to parse no longer stops `test-audit` or `affected`.
- `gate` says when it shows only the end of a failing stage's output: the block
  starts with a note naming how much was left out and the command that prints
  all of it, then a whole line. It keeps up to 8000 characters instead of 2000.
- `BPY006` reads a long string literal in linear time. A 100 KB minified script
  took over half a minute. Quoted `[...]` and `{...}` names, and the arguments
  inside a query, no longer span a second opening bracket.
- `init` merges into a ruff configuration written with dotted keys, as an inline
  table or with lint options directly under `[tool.ruff]`. Before, the result
  could be invalid TOML or switch the project's own rules off.
- `init` does not ignore a rule the project selects by name.
- `init` writes no `mypy.ini`, `ruff.toml` or pytest table beside an existing
  `.mypy.ini`, `[tool.mypy]`, `.ruff.toml`, `pytest.ini`, `tox.ini` or
  `setup.cfg` configuration. It lists the missing mypy and ruff settings.
- `init` adds `-n auto` only when the project declares pytest-xdist, uses a
  `test/` folder as `testpaths`, reads `~=3.N` and `==3.N` floors, and says what
  it really changes. `--check` cannot be combined with `--apply` or `--force`.
- `.gitignore` patterns are matched as git does: `/*` with `!/src`, anchored
  folders and re-included files.
- `affected` no longer reports a pass when pytest ran no test, follows deleted
  files through `[[affected.map]]`, and counts `pytest_plugins` as imports.
- `baseline update` refuses to record a file that does not parse, which hid
  every later finding in it.
- A name defined in both branches of a condition counts once, and a module's
  `__getattr__` and `__dir__` are neither a unit nor a barrel violation.
- `test-audit` skips virtual environments and `__pycache__`, and only `--cov`
  itself counts as coverage in `addopts`.
- `[tool.pytest]` is read as well as `[tool.pytest.ini_options]`.
- Files with a byte order mark are read, and tool output that is not UTF-8 no
  longer stops the gate.
- `BPY006` no longer reports English such as "Delete from favorites", "Select
  photo from gallery" or "create index: %w". A statement without uppercase
  keywords needs a second sign of SQL: a clause, a placeholder, a column type, a
  `snake_case` name or a closing semicolon.
- `gate` leaves a `.baseline-versions.json` that it cannot parse, for example
  one with git conflict markers, as it is and prints a warning that names it.
  Before, it replaced the file and dropped the entries of the other tools.
- `# codeality-py: ignore[BPY006]` works on the closing line of a multi-line
  string too. `check --format json` fills `end_line` for `BPY006`.
- An ignore comment that cannot be read, such as
  `# codeality-py: ignore[BPY006,BPY001]`, is a warning with its line, and
  `baseline check` prints the warnings `check` prints.
- Every file under a configured or discovered test root has the test role, with
  its looser line cap, not only those under `tests/` or named like a test. A
  test root that contains a source root, such as `.`, changes nothing.
- `BPY002` asks for `vector2d.py`, `b2b_order.py` and `uuidv4.py` for
  `Vector2D`, `B2BOrder` and `UUIDv4`. `vector_2d.py` and the names it asked for
  before, such as `vector2_d.py`, are accepted too.
- `gate` exits 3, not 1, when the structural rules or `ruff check` could not do
  their work, as with a source file that is not UTF-8 or a `ruff.toml` that is
  not valid TOML. A syntax error in a source file still exits 1.
- `gate` runs its stages in a read-only checkout. A `.baseline-versions.json`
  that cannot be written is one warning on stderr.
- A `.gitignore` pattern with a broken bracket no longer crashes the check, and
  `baseline check` exits 2 for a baseline file that is not valid, which ended in
  a stack trace.
- `init --ci` keeps the matrix inside the whole `requires-python`, so
  `>=3.11,<3.13` no longer gets a 3.13 cell in which `uv sync` stops.
- `init` reports a `pyproject.toml` it cannot parse, or one that starts with a
  byte order mark, as a conflict and writes nothing, instead of a traceback.
- `init` keeps the CRLF line endings of a `pyproject.toml`.
- `affected` reads changed files whose names are not UTF-8 and prints them
  escaped, instead of stopping with a traceback.
- A project without any test file still fails the pytest stage, and the report
  now says that there is no test and where to add one.
- `check` and `baseline` report findings in files whose names are not UTF-8,
  with the name escaped, instead of stopping with a traceback.
- A test package under another name, such as `checks`, is no longer read as
  source when `testpaths` names it and it holds only tests, and `init` does not
  write it as `import-package` or first party.
- A pytest option with an unbalanced quote, such as `addopts = -m don't` or
  `testpaths = "te'sts"`, no longer ends in a traceback. `test-audit`,
  `affected`, `check` and `init` exit 2 naming the file and the option where
  they read it, and `gate` lets the pytest stage report it.
- `test-audit` no longer counts folders that pytest skips through a
  `norecursedirs` pattern with a slash, `--ignore` or `--ignore-glob`, and
  `affected` no longer selects a test under such a `norecursedirs` pattern.
- A marker that opens with two or more hashes, such as
  `## codeality-py: ignore[BPY006]`, suppresses again.
- The pytest stage of `gate` says that the project has no test file only when
  pytest ran no test, not above a failing doctest.
- A module whose only declaration is the fallback of an import, such as
  `except ImportError: def loads(s)` in `loads.py`, is clean. Before, `BPY001`
  said that it declares nothing.

### Changed

- The generated CI workflow uses setup-uv v10.4.2.
- `affected` no longer runs the whole suite for a `codeality-py.toml` whose
  `[roles]` lists are all that changed. Any other key still does.
- `check` takes about half the time on a large project: each syntax tree is
  walked once, and only a file longer than its line cap is tokenized.

## [0.4.4] - 2026-12-17

### Fixed

- The text report of `gate` ends with the output of each stage that did not
  pass. It showed only `findings`, so a CI log could not tell a vulnerability
  from a network error in `pip-audit`; the output was in `--json` alone.

## [0.4.3] - 2026-12-16

### Fixed

- `affected`, `gate` and `test-measure` no longer hand `GIT_DIR`,
  `GIT_WORK_TREE` and `GIT_INDEX_FILE` to the tools they start.
  `git commit -- <path>` exports a temporary index to its hooks, so a test that
  creates a repository failed there, or wrote into the index of the running
  commit.

## [0.4.2] - 2026-12-16

### Fixed

- The generated CI job sets `UV_PYTHON` for every step. Set on the install step
  only, the gate's `uv run` followed `.python-version` in a repository that has
  one and rebuilt the environment on that Python, without the extras. Move the
  variable to the job's `env` in a workflow generated earlier.

## [0.4.1] - 2026-12-16

### Fixed

- The generated CI job names the exact release of each pinned action. `# v7` is
  a tag that moves, and zizmor reports the comment once it does.
- `init` sets `[tool.uv] default-groups` beside the `quality` group it adds, so
  a plain `uv run codeality-py gate` finds the tool. A project that already
  declares the tool in another group gets no second one.

## [0.4.0] - 2026-12-16

### Added

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## [0.3.0] - 2026-11-29

### Added

- `affected` command: runs only the pytest files that reach the files changed
  since a base ref, widens to the whole suite for `conftest.py`, pytest or
  project configuration, lockfiles, `.env*` files and deleted modules, and ends
  by saying the full gate has not run. Configure it with `[affected]` in
  `codeality-py.toml`. Git runs without the hook repository variables.
- `test-audit` command with the findings `coverage-in-addopts`,
  `missing-testpaths` and `real-sleep-in-tests`, the observations
  `xdist-candidate` and `hook-runs-full-gate`, and `--json` output.
- The wheel ships `CHANGELOG.md` (as `codeality_py/CHANGELOG.md`). `gate`
  compares the installed version with the one recorded in
  `.baseline-versions.json` and, after an upgrade, prints the changelog sections
  in between to stderr, every `### Action required` subsection first, once.
  Commit the file. Under `CI` it prints without recording.

## [0.2.6] - 2026-10-11

### Changed

- The workflow `init` writes pins `actions/checkout` v7, `astral-sh/setup-uv`
  v10.3.0 and `actions/upload-artifact` v7.0.2. An existing `quality.yml` from
  an earlier release now differs and reports a conflict; rerun `init --force` to
  take the new pins.

## 0.2.5

### Fixed

- `BPY002` keeps the underscores a name already has: `is_a_step` belongs in
  `is_a_step.py`, no longer `is_astep.py`. Only a letter left alone by the
  case-boundary split (the `o` of `OAuth`) is folded into the next word.
- A plural acronym is one word: `URLs` belongs in `urls.py` and
  `DownloadedURLsSQL` in `downloaded_urls_sql.py`, not `ur_ls.py`. A one-letter
  interface prefix (`IFileHandler` to `ifile_handler.py`) is unchanged: it
  cannot be told apart from `OAuthClient`.
- `BPY001` accepts an `entrypoint` module that declares nothing: a `__main__.py`
  that imports its entry function and calls it under the `__main__` guard is the
  shape the role exists for. Two declarations are still reported.

## 0.2.4

### Added

- `CODEALITY_PY_TEST_BUDGET_SECONDS` overrides `test-budget-seconds` for one
  run. The budget is a regression guard tuned to the developer's machine, and a
  suite that takes 75 s there took 292-347 s on GitHub's 4-core runners, where
  Python 3.11 and 3.13 fall back to coverage's slow tracer (spectalive/qlctool,
  2026-09-25); the only fix was to raise the committed number and blunt the
  guard everywhere. Unset or empty, nothing changes; a value that is not a
  positive integer is a configuration error (exit 2).
- The pytest stage says which budget applied and where it came from: its text
  line ends in `[budget 600s from CODEALITY_PY_TEST_BUDGET_SECONDS]`, a passing
  stage's detail carries the same note, the over-budget header names the source,
  and `gate --json` gains `budget_seconds` and `budget_source` on every stage
  (`null` when unbudgeted).

## 0.2.3

### Added

- `test-budget-seconds` in `codeality-py.toml`: the gate reports the pytest
  stage as `over-budget` when the suite passes but takes longer, and the detail
  carries pytest's slowest-durations table and the suite-time procedure. A
  consumer's suite had grown to 31 minutes with every gate green; one profiling
  pass found a checker re-parsing the same file 620 951 times per run
  (2026-09-22). Unset, the suite is unbudgeted, so no existing gate changes
  colour on upgrade.
- The pytest stage always runs with `--durations=10`, so the measurement is in
  the output before anyone asks for it.
- `init` scaffolds `pytest-xdist` with `addopts = "-ra -n auto"` and a
  `test-budget-seconds = 300` in `codeality-py.toml`: a suite written parallel
  from its first test stays isolated. A project with its own `[tool.pytest]`
  table keeps it, as before.

## 0.2.2

### Changed

- The CI workflow `init --ci` writes now checks out without persisting the
  GitHub token in the runner's git config. Nothing in that workflow pushes, so
  the credential only widened what a compromised step could reach.

## 0.2.1

### Fixed

- A functional `TypedDict` or `NamedTuple` assigned to a name is the module's
  unit, like the `NewType` beside it. The class syntax is not always available:
  a field named `in`, or any other Python keyword, can only be declared this
  way, and such a module was reported as having no declaration at all.

## 0.2.0

### Changed

- Renamed everywhere: the distribution is `syntopica-codeality-py`, the import
  package is `codeality_py`, the console script is `codeality-py`, and the
  configuration file is `codeality-py.toml`. The old `busirocket-baseline-py`
  releases stay on PyPI and receive no further updates.
- The inline suppression prefix is now `# codeality-py: ignore[...]` and
  `# codeality-py: ignore-file[...]`. Rule codes keep the `BPY` prefix: codes
  are permanent identifiers and never change meaning.

### Migration

- Replace the dependency, rename `baseline-py.toml` to `codeality-py.toml`,
  rewrite any `# baseline-py:` suppression comment, and change
  `uv run baseline-py gate` to `uv run codeality-py gate` in CI.

## 0.1.12

### Fixed

- A failing stage's detail now carries its stderr as well as its stdout. deptry
  reports on stderr, so a red deptry stage in CI showed an exit code and an
  empty detail, and the reader had nothing to act on.

## 0.1.11

### Fixed

- An f-string holding SQL is one `BPY006` finding, reported at the string. Its
  constant parts were reported too, and their positions differ between Python
  3.11 and 3.12, so the same query fingerprinted differently depending on the
  interpreter: a baseline recorded on 3.13 reported one new and one resolved
  finding on a 3.11 runner.
- `init --ci` in a project nested inside a repository writes the workflow at the
  repository root, named `quality-<project>.yml`, with every step running from
  the project directory. GitHub reads workflows only from the root, so the file
  scaffolded inside `tools/nested-tool` was never picked up.

## 0.1.10

### Fixed

- The scaffolded workflow listens on the branch the project is checked out on
  instead of always `main`. Two of the first eight adopters lived on `master`
  and on a feature branch, and a workflow watching `main` never ran for either;
  a nested project reads the enclosing repository's branch.

## 0.1.9

### Fixed

- `init` no longer rewrites a consumer's `[tool.ruff.lint]` `select` and
  `ignore` arrays when merging. The old merge rebuilt each array as a sorted
  set, which kept every code and dropped every comment - and a consumer's ignore
  list is usually a dated ledger of adoption debt, one family per line with the
  count found. The arrays are now extended in place: missing codes land on one
  new line, marked, and nothing else moves. A project with nothing missing is
  reported `unchanged`.
- The scaffolded CI matrix and ruff `target-version` follow the project's
  `requires-python` floor instead of a hard-coded 3.11. A matrix cell below the
  floor failed on `uv sync` before the gate ran; a ruff target below it let
  pyupgrade stop short of the syntax the project may already use.

### Changed

- The scaffolded workflow installs with
  `uv sync --locked --all-extras --all-groups`, so CI audits and tests the same
  environment a local `uv run codeality-py gate` does; a group-only install left
  out the extras the tests import. Its actions are pinned by commit SHA.
- The shipped `mypy.ini` no longer carries a `[mypy-tests.*]` section. The
  gate's mypy stage checks source roots only, so the section relaxed nothing;
  configuration should not promise what the gate does not do.

## 0.1.8

### Added

- `init` now reports a `ruff.toml` sitting beside a pyproject that also declares
  `[tool.ruff]`. Ruff reads one configuration per directory, so the file wins
  outright and the table is never read - silently. The pair builds itself over
  time: init writes the file when no table exists, and a table arrives later.
  Found in consumer-a, which spent a release linting against a config nobody
  read; once the shadow was removed, 1707 findings resolved to 6 real ones.

### Changed

- The shipped deptry ignores gained `DEP004` defaults for the pytest family:
  test tooling legitimately lives in a dev group and is imported only by tests.

## 0.1.7

### Changed

- A missing shadow-stage tool is now `skipped-not-applicable` instead of
  `failed-to-run`. A required tool that cannot run is still a failure; an
  advisory tool that was never installed is not an alarm.
- `init` no longer adds the quality dependency group to a project whose
  `requires-python` floor is below 3.11: the group carries
  `syntopica-codeality-py`, and declaring it there makes every uv resolution
  unsatisfiable. Found adopting the baseline in `consumer-b`, which declares
  `>=3.8` for its Raspberry Pi target.

## 0.1.6

### Added

- `[audit] ignore-vulns` in `codeality-py.toml`: accepted advisories, each
  expected to carry a written reason, reach pip-audit as `--ignore-vuln` flags.
  Found adopting the baseline in `consumer-c`, where platformio 6.x pins
  starlette below the patched release and the gate had no way to accept the
  documented risk.
- `init` records the discovered `import-package`, so coverage measures the
  package instead of a source directory path.

### Changed

- Tests' per-file-ignores grew `S105`, `S106`, `S108` (fixtures hold dummy
  tokens and /tmp sockets) and now ignore the whole `PLR` family (a test factory
  with seven keywords is a fixture, not a design smell).

## 0.1.5

### Changed

- Root discovery now reads the layout a `pyproject.toml` already declares -
  pytest's `pythonpath` and `testpaths`, hatch's wheel `packages` - before
  guessing from directories. Found adopting the baseline in `consumer-c`, a
  firmware host whose Python lives under `host/src` where directory scanning
  sees nothing.
- The test per-file-ignores pattern is `**/tests/**`, so it also reaches nested
  test roots such as `host/tests`.
- `D107` joined the ignore list: an `__init__` that stores its arguments has
  nothing to add to the class docstring.

### Fixed

- The package now passes its own `init`-scaffolded configuration - it had been
  gating itself with ruff's and mypy's defaults instead of the strict config it
  ships, because no `ruff.toml` or `mypy.ini` existed in the repository.

## 0.1.4

### Fixed

- The gate's structural stage now honors a recorded baseline: when
  `.codeality-py-baseline.json` exists it runs `codeality-py baseline check`
  instead of the bare `check`, so recording debt can actually turn the gate
  green. Found adopting the baseline in `atrium`, where 61 recorded findings
  still failed the gate.
- Merging into an existing `[tool.ruff]` no longer drops the per-file test
  ignores and the pydocstyle convention the standalone `ruff.toml` always
  carried. A project that already had a ruff table was held to docstring rules
  in its tests that a fresh project was not.
- The shipped `codeality-py.toml` now carries `coverage-threshold = 80`, which
  the dogfooded config always had and the asset silently lacked.

## 0.1.3

### Changed

- Python 3.11 is now supported. `ast.TypeAlias` handling degrades gracefully: on
  3.11 the PEP 695 syntax cannot parse at all, so nothing is lost. Found
  adopting the baseline in `atrium`, whose `requires-python = ">=3.11"` made the
  quality group unresolvable.
- `init` now discovers what it used to ask for: `source-roots` in
  `codeality-py.toml`, `known_first_party` for deptry, and the import-linter
  root package are filled from the project's real layout instead of `src` and
  `CHANGE_ME` placeholders. The placeholder survives only when nothing is
  discoverable.

## 0.1.2

### Fixed

- Baseline fingerprints no longer collapse several violations of one rule in one
  file into a single entry, which let a fixed finding pay for a new one.
  Identity is now decided per rule: a file-level rule (`BPY001`, `BPY004`)
  identifies itself, a naming rule (`BPY002`, `BPY003`) identifies its symbol,
  and everything else uses the offending line's content plus an occurrence
  counter, so it survives edits elsewhere in the file. Found adopting the
  baseline in consumer-a, where 155 findings recorded as only 91 entries.

## 0.1.1

### Fixed

- Glob patterns now mean what they do everywhere else: `*` stops at a directory
  separator and `**` crosses it. They were matched with `fnmatch`, whose `*`
  crosses separators, so a role or override written for the scripts in a
  repository root silently claimed every file in the tree. Found while adopting
  the baseline in consumer-a, where `entrypoint = ["*.py"]` matched all 106
  files instead of the 40 at the root and hid 25 real `BPY002` findings.

## 0.1.0

Initial release.

### Added

- `codeality-py check`: six structural rules no ruff rule covers, over module
  roles assigned before any file is parsed.
  - `BPY000` parse-error, `BPY001` one-primary-unit, `BPY002` file-matches-unit,
    `BPY003` no-grab-bag-names, `BPY004` max-file-lines, `BPY005`
    barrel-only-init, `BPY006` no-inline-sql.
  - Text and versioned JSON output, four exit codes, inline and configured
    suppressions. The command never writes.
- `codeality-py init`: scaffolds ruff, mypy, deptry, pytest, coverage and CI
  configuration by merging into what a project already has. A project that
  configures ruff gets its `[tool.ruff]` extended, never a `ruff.toml` that
  would silently take precedence over it.
- `codeality-py gate`: runs the whole quality chain. A required tool that is not
  installed fails the gate rather than being skipped.
- `codeality-py baseline update|check`: records migration debt by content
  fingerprint, reports new, known and resolved findings.
