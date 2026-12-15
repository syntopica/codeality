# Migrating to `@syntopica/*` baseline packages

Use this guide when moving from ad-hoc ESLint / Prettier / TypeScript settings
or from older `@repo/*` workspace names to published `@syntopica/eslint-config`,
`@syntopica/prettier-config`, and `@syntopica/tsconfig`.

## Prerequisites

- Node.js 20+
- ESLint 9+ with **flat config** (`eslint.config.*`)
- TypeScript 5.4+ (see [platform-decisions.md](./platform-decisions.md))

## 1. Install packages

```bash
pnpm add -D @syntopica/eslint-config @syntopica/prettier-config @syntopica/tsconfig
```

Use `npm install -D` with the same spec if you use npm.

## 2. ESLint flat config

Remove legacy `.eslintrc.*` and `FlatCompat` bridges. Add `eslint.config.ts` (or
`.mjs`) that imports from `@syntopica/eslint-config/*` — see
[eslint-config README](https://github.com/syntopica/codeality/blob/main/packages/eslint-config/README.md)
and [standards/eslint.md](./standards/eslint.md).

Install **peer** packages required by the stacks you use (Next.js, React, Astro,
and so on). Run ESLint and fix new violations incrementally.

## 3. Prettier

Point `prettier.config.mjs` at `@syntopica/prettier-config` (or `/frontend`,
`/astro`). Install Prettier and optional plugins listed in that package's
`peerDependencies`.

## 4. TypeScript

Extend `@syntopica/tsconfig/*` from your `tsconfig.json` (for example
`./base.json`, `./nextjs.json`).

## 5. Verify

```bash
pnpm exec create-baseline --check
pnpm dlx @syntopica/codeality doctor
```

Or `npx @syntopica/create-baseline --check` outside this monorepo. `doctor`
lists every finding with its fix, including what `--check` does not cover
(library versions, lockfile drift, hooks, ESLint presets and overrides, CI
triggers, release migrations).

## Naming note

Templates in this repository use **semver** ranges for `@syntopica/*` on npm
(for example `^0.1.0`). The root `package.json` may temporarily use
`pnpm.overrides` to resolve those packages from GitHub until they are published.
