# Changelog

## 0.3.1

- The first release with binaries. The 0.3.0 tag has none, because its release
  run failed, so the CI job that its `init --ci` writes has nothing to download.
  Nothing else changed: coming from 0.2.0, read the entry of 0.3.0 too.

## 0.3.0

### Action required

- The CI job of `init --ci` verifies the build attestation of the binary it
  downloads, and fails when a release has none or the binary was replaced. A job
  written before reads as edited: run `init --ci --force` to replace it.
- `check`, `baseline` and `gate` exit 2 when any of the `roots` is missing or is
  not a directory, and name it. Before, one existing root was enough and the
  rest only warned. Remove or correct the entry. A missing test root still only
  warns.
- BSW005 uses the inline SQL detector of the other codeality tools. It now
  reports `INSERT OR IGNORE INTO`, `REPLACE INTO`, `CREATE UNIQUE INDEX` and
  other forms it missed, and no longer reports English such as
  `Delete from favorites`. A green project can turn red.
- An inline `// codeality-swift: ignore[...]` no longer covers BSW001 to BSW004,
  which are about the whole file; use `ignore-file[...] reason: ...`. A warning
  names each ignore that covers nothing.
- A suppression counts only as a comment that starts with the marker: one inside
  a string, or quoted later in a comment, silences nothing.
- `baseline create` and `baseline update` refuse to record while a file does not
  parse, and an entry recorded for a parse error covers nothing.
- A string over several lines is identified by its whole text, so a recorded
  BSW005 for one reads as new; run `baseline update` once.
- `DO NOT EDIT` and `Generated code` mark a file generated only when the
  sentence ends there, so a file that was exempt may now be checked.
- BSW005 reads more: strings are judged with their escapes resolved
  (`"SELECT id\nFROM t"`), and so are the literals inside another one's
  interpolation. A green project can turn red.
- The duplicates stage may report new clones: an `exclude` or `generated`
  pattern now means what it means in `check` instead of matching at any depth,
  and folders such as `vendor`, `dist` or `build` inside a root, like gitignored
  files, are compared. List what must stay out under `exclude`.
- Sources reached only through a linked directory below a root are no longer
  checked. Name the real directory under `roots`.
- A script or hook that passes `check` a path matching no Swift file now gets
  exit 2.
- If `codeality.yml` has a `swift` job for a project in a subfolder and you add
  a Swift project at the git root, rename that job to `swift-<path>` first: the
  root project takes the id `swift`.
- `gate` and the other commands exit 2 when `limits`, `roles` or `duplicates` is
  not a mapping, when a line limit or `duplicates.min-tokens` is below 1, or
  when `duplicates.threshold` is not between 0 and 100. Correct the value or
  remove the key.
- A gate that passed over a `swiftlint` on the `PATH` that cannot start now
  exits 3. Fix or remove that binary.

### Changes

- Fix: an inline ignore on the closing line of a multi-line SQL string covers
  its BSW005; Swift allows no comment after the opening quotes.
- Fix: `init --ci` gives two project paths that differ only in punctuation, such
  as `apps/a-b` and `apps/a/b`, two jobs: the second gets `-2`. It offered to
  replace the first.
- Fix: BSW001 keeps `extension Foo.Kind` with `Foo`, BSW001 and BSW002 read an
  escaped name without its backticks, and BSW002 asks no file name for an
  operator.
- Fix: a file called `main.swift` is an entrypoint without configuration: no
  BSW002, and BSW001 does not count its top-level variables.
- Fix: `baseline check` prints the warnings of the check, such as an inline
  ignore that covers nothing.
- Releases carry prebuilt binaries for Linux and macOS, and the generated CI job
  downloads the one of its version instead of building it. Run
  `codeality-swift init --ci --force` to replace an existing job.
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
- Fix: `check ../Shared/A.swift` checks a file below a root outside the project,
  such as `../Shared`, instead of calling it outside the configured roots and
  passing.
- Fix: the format stage fails to run, instead of passing, when swift format
  reports an error of its own beside findings in excluded files.
- Fix: the generated CI job quotes a project path that YAML would misread.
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
- The duplicates stage compares exactly the files `check` judges: files marked
  generated by their header are left out, and no other ignore list applies.
- Fix: `check`, `gate` and `baseline` exit 2 when none of the configured roots
  exists, instead of passing and emptying the baseline.
- Fix: `init --ci` adds its job as deep as the jobs already there and keeps the
  file's line ends. A `codeality.yml` it cannot edit safely (not YAML, not
  UTF-8, no `jobs:` block, flow mapping) is a conflict that `--force` leaves
  alone, instead of being written as a broken or emptied workflow.
- Fix: `init` no longer takes a `.swiftlint.yml` or `.swift-format` it cannot
  read as UTF-8 for a missing one and replaces it only with `--force`.
- Fix: `init --ci --force` replaces only its own job. A quoted key, a trailing
  comment, a nested key of the same name or a comment before the next job no
  longer leaves the job in place or takes lines of a neighbour with it.
- Fix: `init --check` writes nothing beside `--apply` or `--force`.
- Fix: a write that fails is an infrastructure error that names the file, exit
  3, instead of exit 1, which means findings.
- Fix: `baseline create` and `update` exit 2 on an unknown `--sections` name
  instead of recording it as empty.
- Fix: `codeality-swift.yaml` values of the wrong shape or range are
  configuration errors instead of being ignored or making a stage pass.
- Fix: `init --ci` finds the repository root without running git, so a missing
  git or a checkout owned by another user no longer writes the workflows below
  the project, where GitHub never runs them.
- Fix: a gate stage whose tool fails or cannot start says why and exits 3. An
  invalid `.swift-format` was reported as findings without any, and a
  `swiftlint` that could not start as not installed.

## 0.2.0

- `init --json` prints one JSON object per planned file: its path relative to
  the project, the disposition, the detail and the resulting content. With
  `--check` nothing is written. `codeality install` reads it.
- Fix: a source file that exists but cannot be read (permissions, invalid UTF-8)
  is an infrastructure error, exit 3, instead of being checked as an empty file
  and passing.

## 0.1.0

- Initial release: `check`, `baseline`, `gate` and `init` for Swift sources.
