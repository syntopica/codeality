# code-policy/one-primary-unit

> **Forbid more than one top-level exported unit per file.**

A file that exports two or more top-level units (functions, classes, constants
or types) is reported. A file with no export is not reported by this rule, and a
class counts as one unit however many methods it has; pair it with
`no-hidden-top-level-declarations` and a size cap such as `max-lines` to bound
what a single unit can hold.

**Exemptions (automatically skipped)**

- `*.config.ts` / `*.config.js` / `*.config.mjs`
- `index.ts` / `index.tsx` / `index.js` (barrel files)
- `*.stories.*` files
- Next.js special files: `page.tsx`, `layout.tsx`, `route.ts`, `sitemap.ts`,
  etc. — reserved exports like `GET`, `POST`, `metadata`, `maxDuration` are not
  counted.
- Files under `pages/`: the data functions of the Next.js pages router and the
  `prerender`, `getStaticPaths` and method exports of Astro are not counted.

A unit with two names is one unit: `export default Foo` or
`export default memo(Foo)` beside `export function Foo` is not reported.

**Recommended:** Yes (`error`)  
**Fixable:** No
