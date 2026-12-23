# Changelog

## Unreleased

- The generated CI job uses setup-node v7.2.0, flutter-action v2.24.0 and
  setup-dart v1.9.0.
- The generated CI job names the exact release of each pinned action. `# v7` is
  a tag that moves, and zizmor reports the comment once it does.

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Dart and Flutter
  projects.
