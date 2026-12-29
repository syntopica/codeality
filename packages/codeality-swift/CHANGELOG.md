# Changelog

## Unreleased

- The generated CI job uses setup-node v7.2.0.
- The generated CI job names the exact release of each pinned action. `# v7` is
  a tag that moves, and zizmor reports the comment once it does.
- Fix: `init --ci` gives each project its own job, `swift-<path>` below the git
  root, so a second project no longer conflicts with the first. A `swift` job
  that already runs in the project keeps its id.
- Fix: the duplicates stage no longer passes with nothing compared in a checkout
  below a directory called `build`, `vendor` or `dist`. It names each file to
  jscpd, and fails to run when jscpd analysed none.
- Fix: `check` reads `./Sources` and absolute paths, and exits 2 on a path that
  matches no file instead of reporting nothing. An existing file that the
  configuration leaves out is named on stderr and skipped.
- Fix: `roots: [.]`, `./Sources` or `Sources/` no longer spell paths as
  `./Vendor/V.swift`, so `exclude` and `roles` globs apply to them.
- Fix: the format and swiftlint stages drop findings in excluded and generated
  files, which `check` and the duplicates stage already leave out.
- Hidden directories below a root are no longer walked, so the tool checkout of
  the CI job is not checked as project code.
- Fix: a directory that cannot be read is an infrastructure error, exit 3,
  instead of being skipped.
- A linked directory below a root is no longer followed and is named in a
  warning. Linked files and a root that is a link are still read.

### Action required

- Sources reached only through a linked directory below a root are no longer
  checked. Name the real directory under `roots`.

- A script or hook that passes `check` a path matching no Swift file now gets
  exit 2.

- If `codeality.yml` has a `swift` job for a project in a subfolder and you add
  a Swift project at the git root, rename that job to `swift-<path>` first: the
  root project takes the id `swift`.

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.
- Fix: a source file that exists but cannot be read (permissions, invalid UTF-8)
  is an infrastructure error, exit 3, instead of being checked as an empty file
  and passing.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Swift sources.
