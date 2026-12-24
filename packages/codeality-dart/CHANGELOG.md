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

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Dart and Flutter
  projects.
