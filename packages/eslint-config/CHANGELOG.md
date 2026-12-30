# @syntopica/eslint-config

> Reconstructed from this repository's git history, which starts at the monorepo
> migration. Each entry names the commit that introduced the version.

## Unreleased

### Action required

- Expect `boundaries/dependencies` findings where a file under `formatters/`,
  `validators/`, `mappers/` or `selectors/` (at the root or under `src/`)
  imports from `components/` or `app/`. Move the shared part out of the view.
- Expect new findings in files the presets did not reach before: the scripts of
  Vue components, `.mts` and `.cts` files, JavaScript test files, and everything
  under `tests/`. Fix them, or record the existing ones with
  `eslint --suppress-all` (`lint:suppress` in the templates).
- Add linted `.mts` and `.cts` files, `.d.mts` included, to the `include` of a
  `tsconfig.json`. ESLint reports one that no project covers.
- `eslint-plugin-code-policy` 0.9.0 or newer is required. `/code-quality` uses
  its `boundaries` preset, which older versions do not have.
- Remove a local override that turns `consistent-type-definitions`,
  `no-explicit-any` or `no-empty-object-type` off for `**/*.d.ts`; `/base` does
  it. An `eslint-disable` comment for them in a declaration file is now unused.

### Changes

- fix: `/frontend-boundaries` treats `formatters/`, `validators/`, `mappers/`
  and `selectors/` as shared code. They belonged to no element, so their imports
  were never judged.
- feat: `/vite-vue` applies the base rules to the script of a component, and
  `/code-quality` applies its size, complexity and SonarJS rules to it.
- feat: `/base`, `/node`, `/nextjs`, `/vite-react` and `/code-quality` cover
  `.mts` and `.cts` files.
- fix: `/testing` covers JavaScript test files and `tests/`, as the test
  overrides of `/code-quality` already did for `tests/`.
- fix: the Testing Library rules skip `e2e/` and `playwright/`, where they
  reported Playwright locators.
- fix: the React, Vue, Astro, accessibility, Tailwind and code-policy presets
  skip JSON, Markdown, YAML and CSS files. Combined with `/data-files` they
  threw on the first such file and stopped the lint run.
- fix: `interface` is allowed in declaration files, where a `type` cannot merge.
- fix: `/vite-vue` accepts a label joined to its field by `for`; it asked for
  nesting as well.
- fix: `/tailwind` no longer makes `eslint .` read HTML pages. No parser is set
  for them, so an `index.html` was a parsing error.
- fix: `/nestjs` no longer reports a plain object passed or spread as a DTO.
- fix: `code-policy/view-logic-separation` is off in test files.

### Fixed

- A cached `eslint --cache` run no longer repeats typed results after a
  `tsconfig*.json` of the project root, or a file it extends, changes. `/base`
  puts the effective compiler options in the ESLint settings, which are part of
  the cache key.

## 0.10.2

- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

## 0.10.1

- Update typescript-eslint and declare its ESLint plugin as a runtime
  dependency.

- Update eslint-plugin-security to 4.2.1.

## 0.10.0

### Minor Changes

- feat: `createCodeQualityConfig({ atomic: false })` composes code-policy's new
  `boundaries` preset instead of `recommended`: size and complexity caps,
  SonarJS, test rules and import-boundary rules stay, the atomic-file layout
  goes. Calling it with no argument is unchanged. Needs
  `eslint-plugin-code-policy` with the `boundaries` preset.

## 0.9.0

### Minor Changes

- fix: `/code-quality` imports `@vitest/eslint-plugin`,
  `eslint-plugin-testing-library`, `eslint-plugin-sonarjs` and
  `eslint-plugin-code-policy` unconditionally, so they are now required peers.
  As optional peers a missing one only showed up as ESLint dying at config load.
- fix: `react/prop-types` is off for TypeScript files in `/nextjs` and
  `/vite-react`. It cannot see through `forwardRef`'s generic and reported every
  ref-forwarding primitive that destructures its props (shadcn's `ui/` folder);
  the TypeScript props are the validation.
- chore: package links point at `syntopica/codeality`.

## 0.8.0

### Minor Changes

- feat: `eslint-plugin-regexp` in the base config.

  `security/detect-non-literal-regexp` only notices that a pattern came from a
  variable. This reads the pattern: catastrophic backtracking (ReDoS) written as
  a literal, always-true assertions, character classes that do not match what
  they look like. It found exponential backtracking in this repository's own
  `pnpm-workspace.yaml` parser, which runs against every repo the estate tool
  visits. Requires `eslint-plugin-regexp` as a peer.

- feat: `eqeqeq`, `no-console` and `@typescript-eslint/promise-function-async`.

  None of the three is in `eslint:recommended` or in `strictTypeChecked`.
  `no-console` allows `warn` and `error` - the ones meant to ship - and is off
  under `bin/` and `scripts/` via `createNodeConfig()`, where stdout is the
  product rather than a leftover debugging statement.

- feat: `sonarjs/cognitive-complexity` at 15.

  Cyclomatic `complexity` counts branches; this counts how hard the branching is
  to hold in your head, so nesting costs more than a flat sequence of guards.
  Set to `error`, not `warn`: every lint script runs with `--max-warnings 0` so
  a warning fails anyway, and ESLint's bulk suppressions only apply to errors -
  existing debt has to be expressible as an `eslint-suppressions.json` that
  `lint:prune` can shrink, rather than as a raised threshold.

  **Migration.** Run `pnpm lint:suppress` once. The violations move into
  `eslint-suppressions.json` where review can see them.

- feat: `createAccessibilityConfig()` uses `jsx-a11y`'s `strict` preset.

  `recommended` relaxes exactly the rules that catch what a sighted mouse user
  never hits: an interactive handler on a `div` with no keyboard equivalent, a
  redundant `role`, a label adjacent to its control rather than associated with
  it.

- feat: new `/data-files` subpath - JSON, YAML and Markdown.

  Prettier makes those files consistent; nothing made them correct. A duplicate
  JSON key, a YAML value that reads as a boolean because it is spelled `no`, a
  Markdown heading that jumps two levels. Formatting rules are deliberately
  absent - Prettier owns layout. Peers (`@eslint/markdown`,
  `eslint-plugin-jsonc`, `eslint-plugin-yml`) are optional; compose the subpath
  only if you want them.

### Patch Changes

- fix: `js.configs.recommended` is scoped to JavaScript and TypeScript.

  Unscoped, ESLint's core recommendations applied to every file a config
  touched. With the new `/data-files` subpath that meant a core rule reaching
  for `sourceCode.getAllComments()` on a Markdown file, which throws rather than
  reporting and takes the whole lint run down with a stack trace.

## 0.7.3

### Patch Changes

- fix: `createTailwindConfig()` without options says what is missing.

  `cssConfigPath` is genuinely mandatory - eslint-plugin-tailwindcss v4 resolves
  the design system from the Tailwind entry file - but calling the factory with
  no arguments produced a bare
  `TypeError: Cannot read properties of undefined (reading 'cssConfigPath')`
  thrown from inside ESLint, naming neither the factory nor the option.
  `eslint.config.ts` is loaded by jiti, which does not type-check the call, so
  the type signature never catches it: hit adopting consumer-u, whose config
  predates the option.

  The factory now throws a named error with the fix in it. The type stays
  required, so a TypeScript caller is still checked at compile time.

## 0.7.2

### Patch Changes

- refactor: drop the `.dependency-cruiser.cjs` rule block, keep its globals.

  `eslint-plugin-code-policy` 0.7.3 exempts that file inside the rule itself,
  which is the only place a repo composing the plugin's own preset after this
  config cannot override. `createBaseConfig` still supplies the CommonJS
  globals, which no rule can provide.

## 0.7.1

### Patch Changes

- fix: the CommonJS `.dependency-cruiser.cjs` every adopter writes now lints
  clean out of the box.

  dependency-cruiser loads CommonJS config only, while the shared factory is
  TypeScript, so the file every adopting repo creates is CJS in an otherwise ESM
  project and reaches the factory through jiti. It failed on `__filename`,
  `require` and `module` as undefined globals, and the jiti destructuring read
  as a hidden top-level declaration under the Primary Unit Rule - so every
  adopter was copying the same two relaxations into its own config.
  `createBaseConfig` supplies the CommonJS globals and
  `createCodeQualityConfig`, where the code-policy plugin is registered, turns
  off the one rule.

## 0.7.0

### Minor Changes

- feat: give test files a real size budget instead of an exemption.

  `max-lines` was `off` for `*.{test,spec}` and `__tests__/`, so a test file
  could grow without limit while production code errored at 100. It is now an
  **error at 200** (same counting: blank lines and comments skipped). The rule
  that did fire was the wrong one: `max-lines-per-function` measures the
  top-level `describe` callback, not complexity - a file with 20 trivial `it`
  cases already reported a 62-line arrow, and templates lint with
  `--max-warnings 0`, so it blocked. It is now off for test files; `max-lines`
  governs file size instead.

  `code-policy/file-kind-placement` is re-enabled for test files. It costs no
  extra code (detection is camelCase-prefix based, so a test colocated with its
  subject inherits the subject's folder) and it forbids the `tests/utils/` and
  `tests/helpers/` junk drawers that shared fixtures collect in.
  `one-primary-unit`, `no-hidden-top-level-declarations` and
  `no-inline-types-in-runtime-files` stay off: enforcing those would mean
  exporting or extracting every local builder, which is twice the code for the
  same tests.

  The override globs now also cover `tests/` and `test/`, matching
  `createTestingConfig`'s. Previously a helper under `tests/` that was not
  itself named `*.test.ts` was judged by the full production policy and got none
  of the vitest rules.

  **Breaking for existing adopters**: a repo with test files over 200 lines, or
  with shared test helpers under `utils/`/`helpers/`, will go red on upgrade.
  Split by behaviour and rename the folder semantically; see
  `docs/standards/testing.md#test-file-discipline`.

- feat: ignore test fixtures repo-wide (`tests/fixtures/**`, `__fixtures__/**`).

  A rule that reads the filesystem needs deliberately malformed sample files on
  disk. Linting them reports the very violations they exist to reproduce.

### Patch Changes

- fix: disable `tailwindcss/classnames-order` in `createTailwindConfig`.

  It fought `prettier-plugin-tailwindcss` (the class sorter in
  `@busirocket/prettier-config/frontend`): the two disagree on ordering, so a
  project running both `eslint --fix` and `prettier --write` could never pass
  `lint` and `format:check` at the same time. Prettier is the class sorter of
  record; the rule stays off. Found adopting the baseline in `consumer-t` (111
  order warnings reappeared after every prettier pass).

- fix: give root-level config files (`eslint.config.ts`, `knip.config.ts`, and
  any other `*.config.{ts,mjs,js}`) a real project to lint against.

  `createBaseConfig` set `projectService: true` with no `allowDefaultProject`,
  and template tsconfigs only `include: ["src"]`, so committing a change to a
  root config file died with "was not found by the project service" - the
  lefthook pre-commit hook, not a rule, failing. `allowDefaultProject` now
  covers those globs (capped well under typescript-eslint's 8-file match limit,
  no `**` entries). Type-aware rules are turned back off for that same file set
  via `disableTypeChecked`: the default compiler options behind
  `allowDefaultProject` don't carry the real tsconfig's module resolution, so
  every import in a config file - even `node:path` - came back as an unresolved
  "error" type and `no-unsafe-*` misfired on all of them. Also found adopting
  the baseline in `consumer-t`.

## 0.6.0

### Minor Changes

- feat: resolve the React version instead of detecting it. (`1beb68d`)

  `createNextjsConfig` and `createViteReactConfig` set `settings.react.version`
  to the version of the React installed beside the linted project, and accept a
  `reactVersion` option to override it. `'detect'` survives only as the fallback
  when resolution fails.

  This is a fix for consumers on **ESLint 10**, where the previous `'detect'`
  made `eslint-plugin-react` crash in its own version detection with
  `contextOrFilename.getFilename is not a function` before a single rule ran. It
  is a minor rather than a patch because the presets now expose a new option and
  report a different `settings.react.version` to every rule that branches on it.

### Patch Changes

- fix: ignore `.lighthouseci/` in the base config. (`cb20628`)

  Lighthouse CI report output otherwise fails a lint run that covers the whole
  project directory.

- docs: list the peer packages each export subpath needs. (`648bbe2`)

  The README `Stacks` table gained an `Install alongside` column for all twelve
  subpaths. `/code-quality` composes the testing layer unconditionally, so it
  requires `eslint-plugin-testing-library` and `@vitest/eslint-plugin` even in a
  project with no tests - previously only discoverable by hitting
  `Cannot find module` from `tsc --noEmit`.

## 0.5.0

### Minor Changes

- feat!: remove the `export default` binding from every config module.
  (`d71e1dd`, version bumped in `ee83404`)

  All twelve modules exported their factory both as a named export and as a
  default. The default is gone; import the named factory
  (`import { createBaseConfig } from '@busirocket/eslint-config/base'`). Any
  consumer on a default import breaks, which is why this is a minor and not the
  patch the rest of the release would warrant.

- feat: add a `./testing` sub-export with Vitest and Testing Library rules.
  (`3907b02`)

  `@vitest/eslint-plugin` and `eslint-plugin-testing-library` join the optional
  peer dependencies.

- feat: detect import cycles at full depth. (`23d30b1`)

  `import/no-cycle` dropped its `maxDepth: 1` cap - a shallow cap misses exactly
  the long cycles that tangle large codebases. The same commit adds
  `import/extensions` to the resolver settings: `eslint-plugin-import` defaults
  to `['.js', '.mjs', '.cjs']` for its own export-map resolution, so without
  `.ts`/`.tsx`/`.jsx` listed there every rule needing that resolution silently
  reported nothing on a TypeScript codebase.

### Patch Changes

- fix: add `**/.lighthouseci/**` to the shared global ignores, so Lighthouse
  report output does not get linted. (`cb20628`)

- chore: add `publish:check` (publint + are-the-types-wrong) and the
  `lint:suppress` / `lint:prune` scripts; `lint` now runs with
  `--max-warnings 0`. (`10eefce`, `10372f4`, `fa74362`, `ffb2134`)

## 0.4.2

### Patch Changes

- chore: update dependencies to latest and align the toolchain on pnpm 11.18.0.
  (`3f383fc`)

## 0.4.1

### Patch Changes

- chore: release alongside `eslint-plugin-code-policy@0.5.1`. (`3a2c73f`)

## 0.4.0

### Minor Changes

- feat!: `eslint-plugin-boundaries` v7, stable Tailwind v4 support, dependency
  refresh. (`04a86c1`)

## 0.3.0

### Minor Changes

- feat: add the NestJS preset. (`84ecc6f`)

## 0.2.1

### Patch Changes

- chore: close the version-drift gaps found while adding the version-sync flow.
  (`8703f60`)

## 0.2.0

### Minor Changes

- feat: publish Vue support and tune the rules from real-world validation.
  (`84bb6d2`)

## 0.1.0

Initial release, published before this repository existed; its history lives in
the standalone package repo that the monorepo migration replaced.
