# @syntopica/prettier-config

> Reconstructed from this repository's git history, which starts at the monorepo
> migration. Each entry names the commit that introduced the version.

## Unreleased

- fix: only a managed block at the top level of a Markdown file is kept byte for
  byte. One nested in a list or a quote gained indentation or markers on every
  run, so formatting never settled.

## 0.3.1

- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

## 0.3.0

### Minor Changes

- feat: Markdown keeps `<!-- BEGIN:name -->` ... `<!-- END:name -->` blocks byte
  for byte, so the agent-rules blocks `turbo` and `next dev` rewrite stop
  looping with Prettier. The rest of `AGENTS.md` and `CLAUDE.md` wraps again
  (`proseWrap: always`); 0.2.2 preserved those whole files.

## 0.2.2

### Patch Changes

- fix: `AGENTS.md` and `CLAUDE.md` keep their line breaks
  (`proseWrap: preserve`). `next dev` writes its agent-rules block there as long
  lines and rewrites it whenever the block differs byte for byte, so wrapping
  those files at 80 columns made Prettier and Next undo each other on every run.
  0.2.1 was tagged but never reached npm; this release carries its link fixes
  too.

## 0.2.1

### Patch Changes

- chore: package links and the README point at `syntopica/codeality`; the
  published 0.x still named the old `BusiRocket` repositories.

## 0.2.0

### Minor Changes

- feat: `prettier-plugin-css-order` moves from the base config to `/frontend`
  and `/astro`.

  The base config loaded a CSS plugin, which pulls `postcss` into projects that
  have no stylesheet at all. Adopting rocket-agents, a Node CLI, Prettier
  refused to start: `Cannot find package 'postcss'`. The file's own header
  already said no frontend plugins belonged there.

  A project that formats CSS and extends the base config directly should switch
  to `@busirocket/prettier-config/frontend`, which keeps the plugin. Everything
  else needs no change and loses a dependency chain it never used.

## 0.1.2

### Patch Changes

- chore: point `repository`, `homepage` and `bugs` at the baseline monorepo.

  The published 0.1.1 tarball predates the monorepo migration, so npm still
  linked the retired standalone `BusiRocket/prettier-config` repository. Config
  content is unchanged.

## 0.1.1

### Patch Changes

- chore: republish under the `@busirocket` scope from the baseline monorepo.
  (`2acff2e`)

  The version this repository inherited at the migration; the change that
  produced it predates the monorepo. Config content is unchanged from 0.1.0.

## 0.1.0

Initial release, published before this repository existed; its history lives in
the standalone package repo that the monorepo migration replaced.
