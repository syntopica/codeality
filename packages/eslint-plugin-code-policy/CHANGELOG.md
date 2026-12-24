# eslint-plugin-code-policy

## Unreleased

- fix: `one-primary-unit` accepts every export Next.js and Astro read from one
  file: `maxDuration`, `dynamicParams`, `experimental_ppr`, the options of the
  metadata routes, `sitemap`, `robots` and `manifest` files, the
  `instrumentation` hooks, the data functions of the pages router, and the
  method, `prerender` and `getStaticPaths` exports under `pages/`.
- fix: `one-primary-unit` counts a unit exported by name and as the default
  once, reads the overloads of a default export as one unit, and skips
  `*.stories.*` files.
- fix: `no-hidden-top-level-declarations` sees `memo(Foo, areEqual)`,
  `satisfies` and `as` on a default export, `export =` and `module.exports =` as
  exports.
- fix: `.astro` components, `*.stories.*` files and the `.mts` and `.cts` forms
  of configuration and declaration files are exempt from
  `no-hidden-top-level-declarations` and `no-inline-types-in-runtime-files`.
- fix: `no-inline-types-in-runtime-files` honours the documented `types/`
  exemption, and exempts `proxy.ts` only, not every name that ends that way.
- fix: `file-kind-placement` reads folders from the project root, so the result
  no longer depends on where the repository is cloned.
- fix: `view-logic-separation` takes a function for a component only when its
  name is in PascalCase, it is the default export or it is wrapped in `memo` or
  `forwardRef`, nested wrappers included. Server Actions are skipped, and the
  message suggests a valid hook name.
- fix: `no-mixed-barrel` reports local declarations exported in a list, and
  allows an imported binding as the default export.
- fix: `no-cross-module-deep-imports` allows a package to import its own `src`.
- fix: a name with a digit after `use`, such as `use2FA`, is read as a hook.

## 0.9.2

- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

## 0.9.1

- Update the TypeScript ESLint utilities to 8.73.0 and refresh the build.

## 0.9.0

### Minor Changes

- fix: `one-primary-unit` recognises every Next.js special file by its whole
  name: `global-error`, `global-not-found`, `template`, `default`, `forbidden`,
  `unauthorized`, `proxy`, `instrumentation` and the metadata image routes
  (`opengraph-image`, `twitter-image`, `icon`, `apple-icon`) join `page`,
  `layout`, `loading`, `error`, `not-found`, `route` and `middleware`. Found by
  running the build against the adopting repositories.
- note: with `view-logic-separation` at `error`, vendored shadcn/ui components
  that call `React.useState` or `React.useEffect` are now reported; the rule saw
  only bare `useState` before.
- feat: `configs.boundaries` (also
  `eslint-plugin-code-policy/configs/boundaries`) enables only
  `public-api-imports`, `no-cross-module-deep-imports` and `no-mixed-barrel`,
  without the atomic-file layout.
- fix: exemptions match the file's whole name. `reindex.js`, `myindex.ts`,
  `homepage.tsx` and `myproxy.ts` were exempt as barrels, Next pages or Next's
  proxy because the check compared path suffixes; they are now ordinary modules,
  so `one-primary-unit` and `no-mixed-barrel` can report them. `index.mjs`,
  `index.mts` and `*.d.mts` are now recognised.
- feat: `public-api-imports` and `no-cross-module-deep-imports` check
  `export ... from`, `export * from` and `import('literal')` as well as
  `import`. New `allowedSubpaths` option on `public-api-imports` for subpaths a
  package deliberately exposes.
- fix: `view-logic-separation` no longer treats a `useXxx` custom hook in a
  `.tsx` file as a view, and now reports `React.useState`-style calls and hooks
  inside components wrapped in `memo` or `forwardRef`.
- docs: `one-primary-unit` says what it checks (at most one exported unit); rule
  documentation URLs point at this repository, and the five rules without a page
  now have one.

## 0.8.0

### Minor Changes

- feat: `no-inline-types-in-runtime-files` reports an object type literal
  written into runtime code - an annotation, assertion, parameter, return type
  or type argument such as `({ children }: { children: ReactNode })`. Only the
  outermost literal counts; literals inside named types and ambient
  augmentations are left alone. Existing code will see new errors
  (`anonymousTypeLiteral`): name the shape in its own type file.

## 0.7.4

### Patch Changes

- fix: two internal regexes used capturing groups they never read.

  No behaviour change; `regexp/no-unused-capturing-group` is newly enforced by
  `@busirocket/eslint-config@0.8.0`.

- chore: `eslint-suppressions.json` records six `sonarjs/cognitive-complexity`
  findings in the rule visitors, newly reported at 0.8.0. Debt in a file review
  can see, rather than a raised threshold.

- chore: mutation testing is available on demand (`pnpm run mutation`).

  The first run scored 60.80% against a suite with ~100% line coverage - 374
  mutants survived, so the tests execute every branch and assert loosely. Not a
  CI gate: a run takes over a minute and a surviving mutant is a question for a
  human. `thresholds.break` is set at the measured floor so the number can only
  ratchet upward; raising it is tracked in TODO.md.

## 0.7.3

### Patch Changes

- fix: `no-hidden-top-level-declarations` exempts `.dependency-cruiser.cjs`.

  dependency-cruiser loads CommonJS config only while the shared factory is
  TypeScript, so every adopting repo reaches it through a jiti destructuring at
  module scope - a shape the tool dictates, not the author. eslint-config 0.7.1
  turned the rule off for that file through a flat-config block, which is
  defeated the moment a repo composes `eslint-plugin-code-policy/configs/*`
  after `@busirocket/eslint-config`: the preset re-enables the rule and the
  later block wins. Measured in consumer-p, whose config does exactly that.

  The exemption now lives in the rule, beside the `*.config.*` ones, where no
  order of composition can defeat it. eslint-config keeps supplying the CommonJS
  globals and drops its now-redundant rule block.

## 0.7.2

### Patch Changes

- fix: `file-kind-placement` does not fire on test files.

  A test is named after the unit it covers, so reading that name as a kind
  demanded the test move into `selectors/`, away from the code it tests. Found
  in consumer-i the moment it took `@busirocket/eslint-config@0.7.0`, which
  gives test files real rules instead of a blanket exemption:
  `tests/plans/selectSpacePlans.test.ts` and its sibling started reporting
  `code-policy/file-kind-placement`.

  `is-test-filename` matches the same shape eslint-config scopes its testing
  rules to - `*.test.*` / `*.spec.*`, and anything under `__tests__/`, `tests/`
  or `test/`. The plugin's own colocation fixtures moved from `tests/fixtures/`
  to `fixtures/` for the same reason: under the old path every one of them would
  have been exempt, passing its case for the wrong reason.

## 0.7.1

### Patch Changes

- fix: a PascalCase `.tsx`/`.jsx` file is a component, not a placement-checked
  kind.

  0.7.0 made `file-kind-placement` strip the extension before its suffix check,
  which was right for `orderMapper.tsx` and wrong for every React component
  whose name ends in a kind word. Surveyed across 22 adopting repos: all 45
  files newly matching a kind suffix on a `.tsx` extension were PascalCase
  components - `MarketSelector.tsx`, `DateRangeSelector.tsx`,
  `CategorySelector.tsx` - and none were units that belonged in `selectors/`.
  Reproduced in consumer-r: 0 errors became 11, all false.

  `.ts` is unaffected, since it carries no JSX: `UserMapper.ts` is still a
  mapper. The rule now shares one definition of "component file" with the
  colocation anchor that already had it.

- fix: destructuring one call's result counts as one unit.

  0.7.0 made `one-primary-unit` count every name a pattern binds, which flagged
  two library idioms that cannot be split because the factory returns a single
  object: NextAuth v5's
  `export const { handlers, auth, signIn, signOut } = NextAuth(config)` and
  next-intl's
  `export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)`.
  Both are verbatim from their official setup guides, and both were found in
  real repos (consumer-p, consumer-i).

  A declarator whose init is a call or `new` expression now counts once. The
  case the change targeted is unaffected, because its init is a plain reference:
  `export const { first, second } = source` still counts as two.

## 0.7.0

### Minor Changes

- fix: `file-kind-placement` detects kinds by suffix on every extension.

  `endsWith('Mapper.ts')`, `'Formatter.ts'`, `'Validator.ts'`,
  `'Transformer.ts'` and `'Selector.ts'` anchored detection on `.ts`, so the
  `.tsx` twin of every one of them escaped placement entirely - in a React
  codebase, exactly where mappers and formatters get written. The extension is
  now stripped before the comparison, covering `.tsx`, `.js`, `.jsx` and the
  `.mts`/`.cts`/`.mjs`/`.cjs` variants.

  Breaking for a repo that kept a `*Mapper.tsx` outside `mappers/` and was
  passing only because the rule could not see it.

- feat: `one-primary-unit` counts bound names, not declarators.

  `export const { first, second } = source` is one `VariableDeclaration` with
  one declarator whose `id` is an `ObjectPattern`, so the rule counted it once
  and a file exporting two symbols passed. It now counts every name a pattern
  binds, which is what the Atomic File Rule is about. Array patterns, rest
  elements, defaults and nesting all count the same way.

  Breaking for a file that exports more than one name from a single
  destructuring; the Next.js route exemption is applied per name, so a route
  file destructuring reserved exports is still exempt.

- feat: a schema and the types derived from it count as one unit.

  `export const fooSchema = z.object(...)` plus
  `export type Foo = z.infer<typeof fooSchema>` tripped both `one-primary-unit`
  and `no-inline-types-in-runtime-files`. Adopting the baseline in one real
  repo, that shape was **158 of 296** atomic-file findings, and one whole
  package was nothing else. The fight was unwinnable per file: the type cannot
  move out without importing the schema straight back, so splitting buys a
  two-line file and no separation.

  `z.infer`, `z.input`, `z.output`, `z.TypeOf` and drizzle's `$inferSelect` /
  `$inferInsert` are now exempt in both rules when the value they read is
  declared in the same file. Derived from an import, the type is an ordinary
  second unit and still reports.

- feat: deprecate `atomic-file` and `no-inline-types`.

  Both have been `'off'` in the recommended config since the rules that replaced
  them landed - `one-primary-unit` plus `no-hidden-top-level-declarations` for
  the first, and `no-inline-types-in-runtime-files` for the second. They stay
  exported so a consumer who enabled them directly is not broken, but they now
  carry `meta.deprecated` and `replacedBy`, and are excluded from the package's
  coverage gate as unsupported surface.

### Patch Changes

- refactor: `one-primary-unit` and `no-hidden-top-level-declarations` share one
  binding-pattern walk (`boundIdentifierNames`) instead of each carrying their
  own, so the two rules cannot drift on what a pattern binds.

## 0.6.0

### Minor Changes

- feat: declare `engines: node >=20`.

  The field did not exist before. Under `engine-strict` a new constraint can
  reject an install that previously succeeded, which is why this release is a
  minor rather than the patch the fix below would otherwise warrant.

### Patch Changes

- fix: emit CommonJS type declarations, so `require()` resolves types.

  Every export subpath pointed its `require` condition at the ESM `.d.ts`. All
  five (`.`, `./configs/recommended`, `./configs/strict`, `./configs/react`,
  `./configs/next`) now resolve `require` to a matching `.d.cts`, and each
  subpath uses the nested `import`/`require` form rather than a flat `types` key
  shared by both.

- fix: drop the unused `@types/eslint` runtime dependency.

## 0.5.2

### Patch Changes

- chore: update `@typescript-eslint/utils` to 8.65 and align toolchain
  dependency ranges.

## 0.5.1

### Patch Changes

- refactor: extract the exempt-filename guard shared by `atomic-file` and
  `one-primary-unit` into a single `isExemptEntryFilename` util. The two inline
  copies had already diverged once (`proxy.ts`); behavior is unchanged, and the
  exemption list can no longer drift between the rules.

## 0.5.0

### Minor Changes

- feat(file-kind-placement): add an `allowColocation` option.

  The rule enforced type-based grouping for every placement-checked unit (a
  `use*` hook, `map*` mapper, `format*` formatter, etc.) by requiring a matching
  semantic folder (`hooks/`, `mappers/`, ...) anywhere in its path. That
  conflicts with feature-folder / colocation architecture, where a
  single-consumer hook or util lives next to its consumer rather than in a
  dedicated technical folder.

  The new `allowColocation` option (default `false`, preserving the strict
  policy) exempts a unit when it is colocated with its consumer: the containing
  folder holds an _anchor_ alongside the file — a public-API barrel (`index.*`),
  a component (`PascalCase.tsx`/`.jsx`), or any neighbouring code file that is
  not itself a placement-checked kind (the consumer). A unit orphaned in a
  purely technical folder with no anchor still flags. Enable with
  `['error', { allowColocation: true }]` (composes with `allowGenericFolders`).

## 0.4.4

### Patch Changes

- fix(file-kind-placement): only treat a kind prefix as that kind at a camelCase
  word boundary.

  The kind detection used bare `startsWith`, so identifiers like `userCache`,
  `usersScope`, or `userLockTtlMs` were misreported as hooks (they start with
  `use`), `mapping` as a mapper, and `selected`/`validated`/`formatted` as their
  respective kinds. Prefixes (`use`, `format`, `map`, `validate`, `select`) now
  only match when the next character is uppercase, so `useSync`/`mapEntry` still
  flag while `user*`/`mapping`/`selected` no longer produce false positives.

## 0.4.3

### Patch Changes

- feat(file-kind-placement): recognize Next.js `_`-private folders and add an
  `allowGenericFolders` option.

  Folder matching is now `_`-prefix aware: `_hooks/` is treated as `hooks/`,
  `_utils/` as `utils/`, etc., so `use*` units in Next.js private folders are no
  longer reported as misplaced (and `_utils/` is consistently treated as a
  generic folder). A new `allowGenericFolders` option (default `false`, keeping
  the strict semantic-folder policy) permits `utils/` and `helpers/` at any
  depth as homes for pure helpers; files under such a folder are then exempt
  from placement checks — enable it with
  `['error', { allowGenericFolders: true }]` in projects that organize helpers
  as `utils/<area>/`.

## 0.4.2

### Patch Changes

- refactor: type all rules with TSESTree via a typed `createRule` factory
  (removes internal `any` usage); the package is now linted and type-checked in
  CI.

## 0.3.0

### Minor Changes

- feat: add `no-mixed-barrel` rule to prevent mixing re-exports and inline
  declarations in barrel files

  Barrel files must be either pure re-export hubs or pure declaration files —
  not both. This new rule catches the common mistake of adding `export function`
  / `export const` declarations alongside `export { ... } from` re-exports in
  the same file, which undermines the module-boundary guarantees the plugin
  enforces.

## 0.2.4

### Patch Changes

- Allow semantic folders to contain subdirectories (e.g. `hooks/ai/...`) in
  file-kind-placement rule.

## 0.2.3

### Patch Changes

- Fix rule edge cases and false positives in one-primary-unit, inline-types, and
  hidden declarations rules. Support NextJS js/jsx extensions, properly handle
  metadata re-exports, fix ObjectPattern validation, and permit enums in runtime
  files.

## 0.2.2

### Patch Changes

- Widen `typescript` peer dependency from `^5.4.0` to `>=5.4.0` to support
  TypeScript 6.x without unmet-peer warnings.

## 0.2.1

### Patch Changes

- ### Fixed
  - Fix CI lint failure caused by ESLint traversing into `examples/` and failing
    to resolve unbuilt plugin imports
  - Fix `import-x/newline-after-import` lint error in test utility by removing
    ASI-guard semicolons

  ### Changed
  - Exclude `examples/**` from ESLint global ignores to prevent cross-project
    resolution errors
  - Upgrade all GitHub Actions to latest major versions (`configure-pages` v6,
    `deploy-pages` v5, `upload-pages-artifact` v4, `checkout` v6)
  - Enable GitHub Pages deployment for documentation site

## 0.2.0

### Minor Changes

- 5964bd2: Initial public release of `eslint-plugin-code-policy`.

  Introduces architectural linting for TypeScript projects:
  - `atomic-file` — enforce one exported symbol per file
  - `explicit-barrel-exports` — require explicit re-exports in index files
  - `no-cross-module-imports` — prevent direct cross-module imports
  - `no-default-export` — ban default exports
  - `no-inline-type` — disallow inline type aliases
  - `view-logic-separation` — separate view and logic concerns

  Ships with four ready-to-use config presets: `recommended`, `strict`, `react`,
  and `next`.
