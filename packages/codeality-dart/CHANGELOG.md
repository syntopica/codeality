# Changelog

## Unreleased

### Action required

- `check`, `baseline` and `gate` exit 2 when none of the `source-roots` exists.
  Before, they read no source and passed, and `baseline update` emptied the
  recorded debt. A package that only has tests sets `source-roots: []`.
- A file that holds one sealed hierarchy is now one unit, so `BDT002` asks for
  the name of the sealed class: `sealed class Shape` goes in `shape.dart`.
- `check` exits 2 when a path argument does not exist, or is a directory without
  a checked file.
- The `duplicates` stage scans a checkout under a directory called `build`,
  `dist`, `target`, `coverage`, `vendor` or another excluded name. Before, it
  read no file there and passed with 0.00%. Fix the clones it now finds, or
  record them with `codeality-dart baseline update`.
- The `duplicates` stage fails to run, exit 3, when jscpd analysed no file while
  the project has a source it should have read, such as tracked files that
  `.gitignore` also matches. It follows `respect-gitignore: false`, so it scans
  the ignored sources of such a project too.
- `BDT006` misses fewer statements: `INSERT OR IGNORE INTO`,
  `INSERT OR REPLACE INTO`, `INSERT IGNORE INTO`, `REPLACE INTO`,
  `CREATE UNIQUE INDEX`, `CREATE TEMP TABLE`, `CREATE OR REPLACE VIEW`,
  `CREATE MATERIALIZED VIEW`, `UPDATE users AS u SET`, `UPDATE ONLY`,
  `TRUNCATE TABLE`, and an uppercase query cut off where a table name is
  appended. Move what it now reports to a `.drift` or `.sql` file.
- `check`, `baseline` and `gate` exit 2 when the configured roots together hold
  no Dart file to check, and the message says so when git hides them. Before, a
  project inside an ignored directory passed with 0 files.
- A root outside the project directory, written as an absolute path, or that is
  itself a symlink is now checked in a git repository. Before, git listed none
  of its files and the check passed without reading them.
- A symlink to a `.dart` file is checked like a file. A symlink to a directory
  is still not followed, and a warning names it: list it as a root to check it.
- `check`, `baseline` and `gate` exit 3 when the project is in a git repository
  and git is missing or cannot read it, as with a checkout owned by another
  user. Repair git, or set `respect-gitignore: false`. A project outside any
  repository needs no git.
- `codeality-dart.yaml` exits 2 where it was ignored or crashed before: a scalar
  or a list in place of `limits`, `roles` or `duplicates`, a glob that does not
  parse in `roles` or `sql-globs`, a line limit or `duplicates.min-tokens` under
  1, a negative `test-budget-seconds`, and a `coverage-threshold` or
  `duplicates.threshold` outside 0 to 100.
- A baseline no longer accepts a file that does not parse. `baseline create` and
  `baseline update` record nothing, name the files and exit 1, and an entry
  already recorded for a `BDT000` counts as new in `baseline check` and `gate`.
  Fix the syntax, then run `codeality-dart baseline update`.
- The baseline identifies a SQL string over several lines by its whole text, not
  by the line that opens it. Before, any new query in a recorded string passed.
  Each one already recorded shows once as new and resolved: review it, then run
  `codeality-dart baseline update --sections structure`.
- An inline `// codeality-dart: ignore[...]` no longer covers `BDT001`, `BDT003`
  or `BDT004`, which are about the whole file. On line 1 it silenced them
  without a reason. Write `// codeality-dart: ignore-file[BDT001] reason: ...`;
  a warning names each such comment.
- A suppression counts only as a comment that starts with it. The same text in a
  string, in a block comment or further on in a comment silences nothing now.
- A top-level getter and setter of one name are one unit. `BDT001` no longer
  reports the pair, and `BDT002` asks for its name: `get mode` and `set mode` go
  in `mode.dart`.
- `// DO NOT EDIT` and `// Generated code` mark a file as generated only when
  the sentence ends there. A hand-written file that opens with
  `// DO NOT EDIT without asking ...` was exempt from every rule. List a file
  that loses the exemption but is generated under `roles.generated`.
- `BDT002`, `BDT005` and `BDT007` are reported at the declaration, not at its
  doc comment or annotation, so an ignore on the line of a documented class now
  works. One on the first comment or annotation line stops working: move it to
  the declaration. Recorded `BDT005` and `BDT007` debt under a comment or
  annotation shows as new once: run
  `codeality-dart baseline update --sections structure`.
- `baseline create`, `baseline update`, `baseline check`, `gate` and `init` exit
  2 when given a path. They ignored it: `baseline update lib/a.dart` recorded
  the debt of the whole project, and `init sub` planned the current one. A hook
  that appends file names to `gate` must stop doing so. `check` still takes
  paths, and `--project` names another project.
- `BDT006` finds a query passed inside an interpolation of adjacent strings, as
  in `'x ' 'y ${f('SELECT * FROM users')}'`. It only found it in a single
  string. Move the query out, or record it with
  `codeality-dart baseline update`.
- `BDT001` rejects a top-level variable that can be reassigned in a file under
  `roles.data`, such as `var total = 0;` or `late int later;`. Make it `const`
  or `final`, or move it out. `late final` and final collections still pass.
- `check` exits 2 on a `.codeality-dart-baseline.json` it cannot read, as
  `baseline` and `gate` do. It reads the file now.

### Changes

- `init` no longer needs `flutter` on `PATH`; only `init --ci` reads the Flutter
  version. It also tries `fvm flutter`, skips a banner printed before the JSON,
  and exits 3 naming the command when no version can be read. A failing
  `flutter` no longer puts the Dart version in the CI job.
- `init` keeps `flutter_lints` or `lints` in `pubspec.yaml` while
  `analysis_options.yaml` still includes it, as when its `include` is a list and
  the conflict is not forced.
- The `audit` stage of a workspace member reads the `pubspec.lock` at the
  workspace root, the only one pub writes. Before, it asked for a lock file in
  the member and could not pass.
- `init` fills in an `analysis_options.yaml` that is empty or holds only
  comments. A `pubspec.yaml` that is missing, empty or not valid YAML is a
  configuration error, exit 2, in place of a stack trace.
- `init --ci` builds a job id GitHub accepts from any path. A project in
  `apps/my app` or `example.app` got an id with a space or a dot, which makes
  GitHub reject the whole workflow.
- `check` skips an existing `.dart` file outside the configured roots, or
  excluded, with a warning on stderr that names it, so a hook can pass every
  staged file.
- The generated CI job uses setup-node v7.2.0, flutter-action v2.24.0 and
  setup-dart v1.9.0.
- The generated CI job names the exact release of each pinned action. `# v7` is
  a tag that moves, and zizmor reports the comment once it does.
- `check ./lib`, `check .` and an absolute path now check those files. Before,
  only the bare project-relative spelling matched, and the others passed without
  reading a file.
- `test-roots: [test/]` and `[./test]` mean the same as `[test]`. Before, files
  under such a root were not seen as tests.
- A sealed class and its direct subtypes in one file count as one unit. Dart
  requires them in one library, so `BDT001` could only be suppressed.
- A widget whose superclass is another stateful widget class, such as Riverpod's
  `ConsumerStatefulWidget`, counts as one unit with its state class.
- `BDT006` no longer reports English such as "Delete from favorites", "Select
  photo from gallery" or "create index: %w". A statement without uppercase
  keywords needs a second sign of SQL: a clause, a placeholder, a column type, a
  `snake_case` name or a closing semicolon.
- A source root whose Dart files git hides, while other roots hold some, is
  named in a warning.
- A source file that is not UTF-8 is a `BDT000` finding and the other files are
  still checked. A `codeality-dart.yaml` that is not UTF-8 is a configuration
  error, exit 2, and a file that cannot be read exits 3. Each ended the run in a
  stack trace before.
- A malformed `.codeality-dart-baseline.json` exits 2 and names the section. A
  section that is not an object, or a count that is not a whole number of at
  least 1, ended in a stack trace, and a negative count passed.
- `// codeality-dart: ignore[BDT006]` on the line that closes a multi-line SQL
  string covers it. No comment can follow the opening quotes, so only
  `ignore-file` was left.
- A file that does not parse gives the `BDT000` finding alone. The other rules
  read the tree the parser made up to recover, and reported units without a
  name.
- `baseline create` and `baseline update` replace the file in one step. A write
  that failed half way, as on a full disk, cut the recorded debt.
- `check --fail-fast` counts the files it read, not all it would have read.
- `gate --fail-fast` exits 2 when no source root exists, as `gate` does. Before,
  `dart format` read standard input and reported it as not formatted.
- The headers of FlutterFire CLI, Pigeon, ffigen, jnigen, flutter_gen, slang,
  the Flutter tool and the current protoc_plugin mark a file as generated.
- `init --check` writes nothing when `--apply` or `--force` is also given.
- `check --format json` reports `"baseline_state": "known"` for recorded debt.
  It said `new` for every finding. `check` still fails on recorded debt.
- `codeality-dart check | head -1` ends quietly with exit code 141 when the
  reader closes the pipe. It printed a stack trace and exited 255.
- `BDT002` asks for `ipv4_address.dart` for `IPv4Address`, `uuidv7.dart` for
  `UUIDv7` and `oauth_token.dart` for `OAuthToken`. The older spellings, such as
  `i_pv4_address.dart`, still pass.
- `init --ci` quotes a folder name that YAML would read as something else. The
  job for `apps/x #2` ran in `apps/x`.
- `init --ci` finds the repository root without running git. With git missing or
  refusing the checkout, the workflow was written inside the project, where
  GitHub never reads it, or `init` crashed.
- The `duplicates` stage leaves out files that say in their header that they are
  generated, as the rules do. Their clones cannot be fixed by hand. Clones of
  such files in a recorded baseline show as resolved.

### Fixed

- The inline SQL rule reads a long string literal in linear time. A 100 KB
  minified script could hold the check for tens of seconds. Quoted `[...]` and
  `{...}` names, and the arguments inside a query, no longer span a second
  opening bracket.

- Fix: `init --ci` gives two project paths that differ only in punctuation, such
  as `apps/a-b` and `apps/a/b`, two jobs: the second gets `-2`. It offered to
  replace the first.

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Dart and Flutter
  projects.
