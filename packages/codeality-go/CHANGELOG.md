# Changelog

## Unreleased

### Action required

- A package in a folder called `vendor` below the module root is checked. Only
  the `vendor` folder of the module root holds dependencies.
- The findings about a folder and its package (BGO003 and BGO007) are reported
  when a generated file sorts first in it. They were lost before. Rename or move
  the package, list it in `public-packages`, or record it in the baseline.

### Changes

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

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Go modules.
