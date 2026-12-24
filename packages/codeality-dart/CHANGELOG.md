# Changelog

## Unreleased

### Action required

- `check`, `baseline` and `gate` exit 2 when none of the `source-roots` exists.
  Before, they read no source and passed, and `baseline update` emptied the
  recorded debt. A package that only has tests sets `source-roots: []`.
- A file that holds one sealed hierarchy is now one unit, so `BDT002` asks for
  the name of the sealed class: `sealed class Shape` goes in `shape.dart`.
- (replaces the earlier bullet about path arguments) `check` exits 2 when a path
  argument does not exist, or is a directory without a checked file.

### Changes

- `check` skips an existing `.dart` file outside the configured roots, or
  excluded, with a warning on stderr that names it, so a hook can pass every
  staged file.

### Changes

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

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Dart and Flutter
  projects.
