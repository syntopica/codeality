# Code Quality Standard

## The problem this solves

AI-assisted development creates a recurring pattern of quality debt:

- Everything ends up in one file
- Types defined inline alongside components
- Business logic entangled inside TSX view components
- Duplicated code blocks spread across the codebase
- Functions that do too many things at once

The code-quality layer enforces the opposite: many small, focused, reusable
files, each doing one thing.

## Activation

Add the third layer to any project's `eslint.config.ts`:

```ts
import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
import { createNextjsConfig } from '@syntopica/eslint-config/nextjs'

export default [
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createNextjsConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createCodeQualityConfig(),
]
```

For the full architecture narrative (folders, orchestrators, boundaries,
migration), see
[typescript-frontend-architecture.md](./typescript-frontend-architecture.md).

Add the required devDependencies:

```json
{
  "eslint-plugin-code-policy": "^0.9.2",
  "eslint-plugin-sonarjs": "^4.2.3"
}
```

## Rules

### `code-policy/one-primary-unit` — one declaration per file (error)

> Replaced `code-policy/atomic-file`, which is deprecated and off by default.
> The same intent, split into an export-count check (`one-primary-unit`) and a
> hidden-declaration check (`no-hidden-top-level-declarations`) with precise
> exemptions.

Each file exports exactly one top-level declaration. This is the primary driver
of the "millions of small reusable files" architecture.

**Wrong:**

```ts
// formatters/format.ts — two exports in one file
export function formatDate(d: Date) {
  return d.toISOString()
}
export function formatCurrency(n: number) {
  return n.toFixed(2)
}
```

**Right:**

```ts
// formatters/format-date.ts
export function formatDate(d: Date) {
  return d.toISOString()
}

// formatters/format-currency.ts
export function formatCurrency(n: number) {
  return n.toFixed(2)
}
```

**Automatic exemptions:** `index.*` barrel files, config files (`*.config.*`,
`*.setup.*`), Next.js routing files (`page.tsx`, `layout.tsx`, `loading.tsx`,
`error.tsx`, `route.ts`), and entry-point bootstraps (`main.tsx`, `main.ts` —
disabled via override in `eslint.config.ts`).

**A schema and the types derived from it are one unit.** `z.infer`, `z.input`,
`z.output`, `z.TypeOf` and drizzle's `$inferSelect` / `$inferInsert` are exempt
when the value they read is declared in the same file:

```ts
// schemas/fooSchema.ts — one unit, not two
export const fooSchema = z.object({ id: z.string() })
export type Foo = z.infer<typeof fooSchema>
```

The type is the schema's signature. Extracting it would import the schema
straight back, producing a two-line file and no separation at all. The base has
to be local: a type derived from an imported schema is an ordinary second unit
and still reports.

**A destructured export counts every name it binds.**
`export const { first, second } = source` is two units, not one, even though it
is a single declarator.

---

### `code-policy/no-inline-types-in-runtime-files` — types in dedicated files (error)

> Replaced `code-policy/no-inline-types`, which is deprecated and off by
> default. The new rule draws the same line but only inside runtime files, so a
> pure type module is not reported.

`interface` and `type` alias declarations must live in dedicated type files, not
alongside the code that uses them.

**Wrong:**

```ts
// components/UserCard.tsx
type UserCardProps = { name: string; avatar: string }

export function UserCard({ name, avatar }: UserCardProps) {
  return <img src={avatar} alt={name} />
}
```

**Right:**

```ts
// types/user-card-props.ts
export type UserCardProps = { name: string; avatar: string }

// components/UserCard.tsx
import type { UserCardProps } from '../types/user-card-props'
export function UserCard({ name, avatar }: UserCardProps) {
  return <img src={avatar} alt={name} />
}
```

**Exception:** Simple one-off inline object types in function signatures are
allowed (e.g., `{ children: ReactNode }`) because they don't define a named,
reusable contract.

**Exception:** a type derived from a schema declared in the same file, exactly
as under `one-primary-unit` above.

---

### `code-policy/view-logic-separation` — no logic in TSX views (warn)

`.tsx` view components must not contain state management, side effects, or
handler logic. These belong in custom hooks.

**Presentation-only contract (team standard):** TSX should focus on **what is
shown** and **small, local presentation concerns** — for example class names,
layout spacing, deriving a display color from props, or a one-line label from a
flag. **Heavy logic** (DB access, API/SDK calls, multi-step rules, non-trivial
async) must live in **hooks** plus **`services/`** (or server-only modules), not
in the TSX file. See
[typescript-frontend-architecture.md](./typescript-frontend-architecture.md#tsx-presentation-contract).

**Wrong:**

```tsx
// components/SearchBar.tsx
export function SearchBar() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])

  useEffect(() => {
    fetch(`/api/search?q=${query}`)
      .then((r) => r.json())
      .then(setResults)
  }, [query])

  const handleClear = () => setQuery('')

  return <input value={query} onChange={(e) => setQuery(e.target.value)} />
}
```

**Right:**

```ts
// hooks/useSearch.ts
import { useEffect, useState } from 'react'

export function useSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])

  useEffect(() => {
    fetch(`/api/search?q=${query}`)
      .then((r) => r.json())
      .then(setResults)
  }, [query])

  return { query, setQuery, results }
}
```

```tsx
// components/SearchBar.tsx
import { useSearch } from '../hooks/useSearch'

export function SearchBar() {
  const { query, setQuery } = useSearch()
  return <input value={query} onChange={(e) => setQuery(e.target.value)} />
}
```

---

### `code-policy/no-cross-module-deep-imports` — no deep internal imports (error)

Import from another module's public API, never from its internal file paths. The
rule reads relative paths only: one that goes up two levels or more, names
another module and enters its `src/`. An alias such as `@/features/billing/...`
is not checked.

**Wrong:**

```ts
// packages/web/src/invoice-date.ts
import { formatDate } from '../../billing/src/formatters/format-date'
```

**Right:**

```ts
// packages/web/src/invoice-date.ts
import { formatDate } from '@acme/billing'
```

---

### Complexity and size limits

| Rule                     | Severity  | Limit                    | What it catches                                               |
| ------------------------ | --------- | ------------------------ | ------------------------------------------------------------- |
| `max-lines`              | **error** | **100** meaningful lines | Files that should be split (`skipBlankLines`, `skipComments`) |
| `max-lines-per-function` | **warn**  | **50** meaningful lines  | Functions that should be split or delegated                   |
| `complexity`             | warn      | 10                       | Too many branching paths                                      |
| `max-depth`              | warn      | 4                        | Deeply nested logic                                           |
| `max-params`             | warn      | 4                        | Functions needing an options object instead                   |

**Note on “50 vs 100”:** ESLint applies one `max-lines` policy per file. This
baseline uses a **hard error at 100** lines. The **50-line** band is a
**team/review** signal (see architecture doc); it is not a second ESLint
severity on the same rule.

Overrides apply to `*.config.*`, test files, and Next.js App Router special
files (see
[`code-quality.ts` in eslint-config](https://github.com/syntopica/codeality/blob/main/packages/eslint-config/src/code-quality.ts)).

Test files are not exempt, they have their own budget: `max-lines` is an **error
at 200**, `max-lines-per-function` is off (it measures the `describe` wrapper,
not complexity), and of the code-policy rules only `file-kind-placement` stays
on. The full table and the reasoning are in
[the testing standard](./testing.md#test-file-discipline).

Warnings do not block CI unless your pipeline treats warnings as errors. Errors
(`max-lines`, code-policy, boundaries) block by default.

---

### `sonarjs/no-identical-functions` — duplicated function bodies (error)

Two functions with the same implementation must be merged or generalised.

### `sonarjs/no-duplicated-branches` — duplicated conditional branches (error)

```ts
// Wrong — both branches do the same thing
if (isAdmin) {
  return processRequest(req)
} else {
  return processRequest(req)
}
```

### `sonarjs/no-duplicate-string` — repeated string literals (warn, threshold: 4)

A string appearing 4+ times should be extracted to a constant.

---

## Cross-file duplication (jscpd)

ESLint, including sonarjs, analyzes one file at a time. `no-identical-functions`
only catches clones inside a single file. Cross-file copy-paste (a new file that
reimplements logic that already exists elsewhere instead of importing it) is the
dominant AI failure mode, and needs a whole-repo pass to catch.

[jscpd](https://github.com/kucherenko/jscpd) v5 (token-based, Rust engine)
provides that pass. jscpd 5.x is a Rust binary that reads JSON only, so this
gate cannot ship as a factory the way knip, dependency-cruiser and lefthook do.
It ships as `jscpd.json` inside `@syntopica/quality-config` plus the
`baseline-dupes` runner that points jscpd at it - one file, read in place, never
copied into the consuming repo. Run it with `pnpm dupes`; it is wired into
`check:ci`. To read the config directly, resolve
`@syntopica/quality-config/jscpd`.

**The knobs and their rationale:**

| Key         | Value                                                                        | Rationale                                                                                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minTokens` | `70`                                                                         | Below this, matches are boilerplate noise, not real duplication.                                                                                                                             |
| `threshold` | `1`                                                                          | Percent of duplicated lines allowed, strict because a healthy codebase sits close to 0%. jscpd fails the build only once total duplication crosses this threshold, not on every clone found. |
| `format`    | code only (`typescript`, `tsx`, `javascript`, `jsx`, `vue`, `astro`, `rust`) | YAML/JSON/Markdown are excluded: config and doc duplication across templates is intentional and would drown the signal.                                                                      |
| `gitignore` | `true`                                                                       | Respects the project's own ignore rules.                                                                                                                                                     |
| tests       | scanned on purpose                                                           | AI duplicates test scaffolding as readily as production code; excluding it would hide half the problem.                                                                                      |

**On a failure:** fix the duplication - extract the shared unit into its own
file, per the Atomic File Rule. Raising `threshold` or adding an `ignore` entry
is a documented, reviewed decision explained in the PR description, never a
silent bump to get CI green.

**What it cannot catch:** semantic duplication - the same logic written with
different tokens. For in-file cases, `sonarjs/no-identical-functions` still
applies; cross-file semantic duplication needs manual review.

---

## Folder conventions enforced by these rules

```
src/
  components/       # UI composition; colocated types/hooks/const per component
  hooks/            # Shared hooks only after reuse is proven
  types/            # Shared types only after reuse is proven
  formatters/       # Pure functions, one per file and one folder per kind
  validators/       # (also mappers/ and selectors/)
  const/            # Shared constants (or constants/ — match project convention)
  services/         # External integrations (SDKs, APIs), bounded per provider
  store/            # Global client state (optional)
```

Layered imports (`components` → `shared` only; `shared` → `services`) are
enforced by `@syntopica/eslint-config/frontend-boundaries` when you use
`createNextjsConfig`, `createViteReactConfig`, or `createAstroConfig`. See
[typescript-frontend-architecture.md](./typescript-frontend-architecture.md).

Each file in `components/` should be readable without understanding integration
details. Each file in `hooks/` should be testable without rendering anything.

## Tuning

To adjust a limit for a specific file or block, use inline comments:

```ts
// eslint-disable-next-line max-lines-per-function -- generated parser, not hand-maintained
export function parseComplexSchema(input: unknown) { ... }
```

To permanently adjust a project-wide threshold, extend the config in your local
`eslint.config.ts`:

```ts
export default [
  ...createCodeQualityConfig(),
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'max-lines': ['warn', { max: 200 }], // justified: domain is inherently verbose
    },
  },
]
```

To keep every check except the atomic-file layout (one exported unit per file,
no hidden helpers, types in their own files, kind-based placement, view/hook
split), use `createCodeQualityConfig({ atomic: false })`. Size and complexity
caps, SonarJS, the test rules and the import-boundary rules stay. Measured on
agent-driven changes, the layout cost more to keep and did not change
correctness ([evidence](../evidence/2026-10-12-agent-token-measurement.md)), so
choosing it is a trade-off, not a lapse.

## Startup cost of many small files

A Node CLI or server that ships its source unbundled loads every file at start.
Measured on a 968-module strict tree, launch to first menu took 506 ms unbundled
against 420 ms for the original layout, and 204 ms against 202 ms once both were
bundled into one file. So ship one bundled entry; the layout then costs nothing
at startup. The gate CLIs here do exactly that through `cliTsupOptions` in
`packages/gate-kit`; for another package:

```ts
// tsup.config.ts
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['esm'],
  target: 'node22',
  // Inline the package's own modules; leave dependencies to node_modules.
  bundle: true,
  clean: true,
  sourcemap: true,
})
```

Point `bin` at `dist/cli.js`. A lazy entry (`await import('./app.js')` after the
flags are parsed) also makes `--version` and `--help` about six times faster,
but does not help a normal launch, which needs the whole app.
