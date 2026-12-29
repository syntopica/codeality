# ESLint Standard

## Mandatory decisions

- **Flat config only.** No `.eslintrc.*` files. No `FlatCompat`. Migration is a
  hard requirement before a project can consume shared configs.
- **Type-aware linting is enabled.** Shared configs must receive the consumer
  project's `tsconfigRootDir`. Do not hardcode the shared package directory.
- **Prettier handles formatting.** `eslint-config-prettier` is always the last
  entry. No stylistic lint rules. No `prettier/prettier` enforcement via ESLint.
- **Import hygiene.** Shared Prettier includes
  `prettier-plugin-organize-imports` for sort-on-format. ESLint enforces
  correctness only: no cycles, no duplicates, no self-imports
  (`eslint-plugin-import`), plus unused-import removal — not a second competing
  import-order fixer.

## Layer model

Configs compose left to right. Each layer can only add rules, not loosen them.

```text
base → framework extension → local architecture rules
```

### `@syntopica/eslint-config/base`

Generic JS/TS correctness. No framework knowledge. Contains:

- `@eslint/js` recommended
- `typescript-eslint` strict type-aware rules + consistency
  (`consistent-type-definitions: type`, `prefer-readonly`)
- `eslint-plugin-import` — hygiene rules only (no cycles, no duplicates, no
  self-imports)
- `eslint-plugin-unused-imports` — hard fail on unused imports
- `eslint-plugin-promise` — prefer async/await over `.then()`, no nested
  promises, param naming
- `eslint-plugin-security` — bans `eval()`, detects ReDoS-prone RegExp, path
  traversal, timing attacks
- `eslint-config-prettier` last

It covers `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts` and `.cts`.

In declaration files (`*.d.ts`, `*.d.mts`, `*.d.cts`),
`consistent-type-definitions`, `no-explicit-any` and `no-empty-object-type` are
off: augmenting a module or a global needs an `interface`, because a `type` does
not merge. For an augmentation written in an ordinary `.ts` file, disable the
rule on that line and say why:

```ts
declare module 'fastify' {
  // Declaration merging needs an interface.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface FastifyRequest {
    userId: string
  }
}
```

### `@syntopica/eslint-config/nextjs`

Adds `@next/eslint-plugin-next` core-web-vitals rules, full
`eslint-plugin-react` correctness rules (leaked render, unstable nested
components, no danger, self-closing), `eslint-plugin-react-hooks`, and
`createFrontendBoundariesConfig()` (app / components / shared / services). See
[typescript-frontend-architecture.md](./typescript-frontend-architecture.md).

### `@syntopica/eslint-config/frontend-boundaries`

Exports `createFrontendBoundariesConfig()` for the same layer map without the
Next.js plugin. Use when you do not use `createNextjsConfig` or
`createViteReactConfig`.

### `@syntopica/eslint-config/vite-react`

Adds full `eslint-plugin-react` correctness rules, `eslint-plugin-react-hooks`,
`eslint-plugin-react-refresh`, and `createFrontendBoundariesConfig()`.

### `@syntopica/eslint-config/vite-vue`

Adds `eslint-plugin-vue`, `eslint-plugin-vuejs-accessibility` and
`createFrontendBoundariesConfig()`, and applies the base rules to the script of
every `.vue` file. The `no-unsafe-*` rules stay off there: outside `vue-tsc`
another component is an opaque module, so everything read from one would be
reported. With `/code-quality`, components also get the size, complexity and
SonarJS rules.

A label may be joined to its field by nesting or by `for`; either one passes.

### `@syntopica/eslint-config/astro`

Adds `eslint-plugin-astro`, `.astro` parser setup, Astro-specific correctness
overrides for TypeScript in `src`, and `createFrontendBoundariesConfig()` (same
layer map as Next.js / Vite React). See
[typescript-frontend-architecture.md](./typescript-frontend-architecture.md).

**Note:** `code-policy/view-logic-separation` only runs on files whose path ends
in `.tsx` (plugin implementation). `.astro` scripts are not matched; extract
React UI to `.tsx` if you want that rule to apply.

### `@syntopica/eslint-config/node`

Adds Node.js globals and enforces `unicorn/prefer-node-protocol`.

### `@syntopica/eslint-config/nestjs`

The Node preset for services with dependency injection.
`consistent-type-imports` is off because injection needs the class at runtime.
`no-unsafe-class-instance-assignment` and `no-misused-spread` are off because a
DTO is a class only for its validation decorators, and passing or spreading a
plain object of that shape is normal.

### `@syntopica/eslint-config/code-quality`

Structural enforcement layer — see [code-quality.md](./code-quality.md).

### `@syntopica/eslint-config/accessibility`

WCAG 2.1 AA enforcement via `eslint-plugin-jsx-a11y` — see
[accessibility.md](./accessibility.md).

### `@syntopica/eslint-config/tailwind`

Tailwind CSS class ordering, contradiction detection, and shorthand enforcement
via `eslint-plugin-tailwindcss`. Only add to projects that use Tailwind CSS.

## Factory usage

Shared ESLint configs are exported as factories so they resolve relative to the
consumer project:

```ts
import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createNextjsConfig } from '@syntopica/eslint-config/nextjs'

export default [
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createNextjsConfig({ tsconfigRootDir: import.meta.dirname }),
]
```

## Adding project-specific architecture rules

Create `eslint.architecture.ts` in your project root and spread it as the third
layer.

A flat config that names `boundaries/dependencies` again replaces the options of
the preset, and `boundaries/elements` replaces its elements. Spread the ones
`createFrontendBoundariesConfig()` returns and add yours, as
`templates/nextjs-app/eslint.architecture.ts` does.

## What is forbidden

- `.eslintrc.*` files
- `FlatCompat` in new projects
- `prettier/prettier` ESLint rule
- Stylistic rules that duplicate Prettier behaviour
- Adding `eslint-plugin-boundaries` rules directly to the shared base
- Mixing framework rules into `base.ts`
