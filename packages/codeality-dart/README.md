# codeality_dart

Strict quality gate for Dart and Flutter projects, part of
[codeality](https://github.com/syntopica/codeality).

```sh
dart pub global activate codeality_dart
codeality-dart init            # plan what would change
codeality-dart init --apply --ci
codeality-dart gate
```

Commands: `check` (structural rules `BDT000`-`BDT007`),
`baseline create|update|check` (debt), `gate` (format, analyze, structure,
duplicates, test with coverage, audit), `init` (merge config and CI).

`check` takes paths, relative to the project root or absolute, and then reports
only the files they name. A `.dart` file that exists but is outside the
configured roots or excluded is skipped with a warning, so a hook can pass every
staged file. A missing path, or a directory without a checked file, exits 2.
`baseline`, `gate` and `init` always cover the whole project and exit 2 when
given a path; `--project` names another project.

Pair it with the lint set in
[`codeality_lints`](https://pub.dev/packages/codeality_lints).
