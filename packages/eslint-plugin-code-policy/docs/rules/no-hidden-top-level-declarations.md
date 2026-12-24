# code-policy/no-hidden-top-level-declarations

> **Forbid internal module-scoped logic and helpers.**

Files cannot contain private/unexported top-level declarations that hide
complexity. If a helper is needed, it should be extracted to its own file and
imported explicitly.

A declaration counts as exported however it leaves the file: a specifier list,
`export default Foo`, `export default memo(Foo, areEqual)`,
`export default meta satisfies Meta`, `export = foo` or `module.exports = foo`.

**Exemptions**

- `*.config.*` and `*.d.ts` files, `.mts` and `.cts` included
- `.vue` and `.astro` components, whose bindings cannot be exported
- `*.stories.*` files and `proxy.ts`

**Recommended:** Yes (`error`)  
**Fixable:** No
