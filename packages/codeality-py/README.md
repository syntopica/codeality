# codeality-py

Structural linter and config scaffolder for Python: atomic files, placement,
size caps, no inline SQL. Brings the same discipline as
`@syntopica/eslint-config` and `cargo-baseline` to Python projects.

- **Design spec:**
  [docs/superpowers/specs/2026-08-31-python-baseline-design.md](https://github.com/syntopica/codeality/blob/main/docs/superpowers/specs/2026-08-31-python-baseline-design.md).

## Install

```bash
uv add --dev syntopica-codeality-py
```

## Usage

```bash
codeality-py init [--check|--apply|--force]  # scaffold ruff, mypy, deptry,
                                            # pytest, coverage and CI config
codeality-py check                           # run the structural rules
codeality-py gate                            # run the whole quality chain
codeality-py baseline update|check           # track migration debt
codeality-py affected [--base REF] [-- ...]  # run only the tests a change reaches
codeality-py test-audit [--json]             # find what makes the suite costly
```

`init` never overwrites: it merges into existing configuration, or reports a
conflict. When mypy, ruff or pytest is already configured in another file those
tools read, `init` writes no second one and names the settings that file lacks.
`check` never writes. `gate` fails when a required tool is absent rather than
skipping it.

## Inner loop: `affected`

`codeality-py affected` runs pytest on the test files that import, directly or
transitively, a Python file changed since `--base` (default `HEAD`: committed
since, staged, unstaged and untracked). The test files are the ones a bare
`pytest` collects: what `testpaths` matches, or the whole project when it is not
set or matches nothing, plus the `test-roots` you configured. It builds a static
import graph with `ast`, so there is no state to keep, no first full run and no
new dependency. `pytest-testmon` was rejected for the opposite reasons: it keeps
a `.testmondata` database, traces coverage on every run and needs a full run
first. `--plan` prints the pytest command without running it, and everything
after `--` goes to pytest. When `addopts` collects coverage, `--no-cov` is
added, because a subset would fail the coverage threshold.

The whole suite runs when a change can reach every test without an import: a
`conftest.py`, `pytest.toml`, `pytest.ini`, `tox.ini`, `setup.cfg`,
`pyproject.toml`, `codeality-py.toml` (unless only its `[roles]` lists changed),
a lockfile, an `.env*` file, or a deleted module. When no test reaches the
changed files, the command says they are untested and never reports a pass.
Every run ends by saying the full gate has not run. Git runs without `GIT_DIR`,
`GIT_WORK_TREE` and `GIT_INDEX_FILE`, so it works inside a hook of a linked
worktree.

Dynamic imports are followed only for a literal name in
`importlib.import_module("x")`, `__import__("x")` or `pytest.importorskip("x")`.
A relative `import_module` name is resolved against a literal `package`, else
against the importer's folder. Declare the rest in `codeality-py.toml`:

```toml
[affected]
widen = ["fixtures/**"]          # a change here runs the whole suite

[[affected.map]]
when = "migrations/*.sql"        # a non-Python file...
to = ["src/app/db"]              # ...counts as a change to these paths
```

`codeality-py test-measure [--project DIR] [--json]` runs the pytest on PATH
once, with the project's configuration. It reports setup, call and teardown time
and ranks the ten slowest tests by their combined phase time. In parallel suites
these are accumulated worker seconds. The command exits with pytest's status on
failure or 1 when fixture setup exceeds both call time and 50 ms in the whole
run. Pytest diagnostics go to stderr so callers can parse the JSON on stdout.

## Suite audit: `test-audit`

Findings exit 1; observations never change the exit code. Both print their
evidence, and `--json` emits `schemaVersion`, `findings` and `observations`.

| Name                  | Kind        | Reported when                                                               |
| --------------------- | ----------- | --------------------------------------------------------------------------- |
| `coverage-in-addopts` | finding     | `addopts` has `--cov*`, so every run pays for tracing.                      |
| `missing-testpaths`   | finding     | No `testpaths` and a bare run walks 100 or more directories with no test.   |
| `real-sleep-in-tests` | finding     | A literal `time.sleep(n)`, or awaited `asyncio.sleep(n)`, of 0.5s or more.  |
| `xdist-candidate`     | observation | 40 or more test files and no `-n` in `addopts`.                             |
| `hook-runs-full-gate` | observation | A lefthook, husky or `.githooks` hook runs `pytest` or `codeality-py gate`. |

`asyncio.sleep` counts only where it is awaited directly, or given to
`asyncio.run` or `run_until_complete`, outside an `asyncio.timeout` or
`timeout_at` block, so a sleep a timeout or a cancel ends is not reported. One
gathered with others is missed. The test files and every `conftest.py` above
them are read, under whatever name they import `time`, `asyncio` or `sleep`.
Each sleep counts once in the total, also one in a fixture that many tests use.

## Rules

| Code     | Rule                | Enforces                                                       |
| -------- | ------------------- | -------------------------------------------------------------- |
| `BPY000` | `parse-error`       | A file that fails to parse is a finding, never a silent skip.  |
| `BPY001` | `one-primary-unit`  | Exactly one primary declaration per ordinary module.           |
| `BPY002` | `file-matches-unit` | File name is the snake_case of its primary declaration.        |
| `BPY003` | `no-grab-bag-names` | No `utils`, `helpers`, `misc` or `common` in any path segment. |
| `BPY004` | `max-file-lines`    | Code-line cap per file; tests get their own, looser cap.       |
| `BPY005` | `barrel-only-init`  | `__init__.py` holds imports, `__all__` and nothing else.       |
| `BPY006` | `no-inline-sql`     | SQL lives in resource files, not in string literals.           |

## Suppressions

```python
cursor.execute("SELECT 1 FROM t")  # codeality-py: ignore[BPY006]
# codeality-py: ignore-file[BPY001] reason: one protocol with its two messages
```

`ignore` covers a finding on the same line; for a multi-line string, the opening
or the closing one. `BPY001`, `BPY003` and `BPY004` judge the whole file and
need `ignore-file` with a reason. Each marker takes one code, and one comment
can hold several markers. `check` warns about a marker it cannot read and about
one that covers nothing. `BPY000` cannot be suppressed.

## Coverage

```toml
# codeality-py.toml
import-package = ["api", "jobs"]   # one name or a list; default: every source root
coverage-threshold = 80
```

The gate measures every package named here. Without `coverage-threshold` the
`fail_under` of the project's own coverage configuration decides.

Without `import-package`, a source root such as `.` also holds the tests. `init`
then writes them to `omit` under `[tool.coverage.run]`, unless the project
already configures coverage in `pyproject.toml`.

## Scope of a check

Without `source-roots` the check reads `src`, or the packages at the project
root, or the whole project when its modules lie at the root, plus the folders a
pytest `pythonpath` or a hatch wheel names. A `source-roots` entry that does not
exist is a configuration error (exit 2), and so are source roots without a
Python file to check, however many tests there are. One empty source root among
others, or a missing test root, is a warning. The root `.gitignore` is applied
with git's own rules. `check --format json` marks findings recorded in the
baseline with `"baseline_state": "known"`.

## Suite time budget

```toml
# codeality-py.toml
test-budget-seconds = 300
```

Past the budget a passing suite is a finding: the pytest stage reports
`over-budget`, exits 1, and its detail carries the slowest tests. The
procedure - profile, make the unit under test cheaper, parallelise, serialise
what must stay shared - is in
[docs/standards/testing.md](https://github.com/syntopica/codeality/blob/main/docs/standards/testing.md#suite-time-budget).

The budget is tuned to the machine the suite is developed on. A slower
environment, such as a CI runner, sets its own for the run instead of raising
the committed number for everyone:

```yaml
# .github/workflows/quality.yml
env:
  CODEALITY_PY_TEST_BUDGET_SECONDS: '600'
```

When `CODEALITY_PY_TEST_BUDGET_SECONDS` is set it replaces
`test-budget-seconds`; unset or empty, it changes nothing. A value that is not a
positive integer is a configuration error (exit 2), never silently ignored. The
pytest stage names the budget it was held to and where it came from -
`budget 600s from CODEALITY_PY_TEST_BUDGET_SECONDS` - in its text line, its
detail, and the `budget_seconds` and `budget_source` fields of `gate --json`.

## Exit codes

| Code | Meaning                                                         |
| ---- | --------------------------------------------------------------- |
| 0    | All blocking checks passed.                                     |
| 1    | Policy findings.                                                |
| 2    | Invalid usage or invalid configuration.                         |
| 3    | Infrastructure failure: a required tool is missing or unusable. |

`gate` exits 3 also when a stage ran and could not do its check: the structural
rules met an unreadable file, or ruff its own broken configuration.

## License

MIT
