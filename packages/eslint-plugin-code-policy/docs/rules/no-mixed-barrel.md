# code-policy/no-mixed-barrel

> **Forbid `index.*` files that mix re-exports with inline declarations.**

An `index.ts`, `index.tsx` or `index.js` that re-exports from other modules must
not also declare and export its own code. Keep the barrel a pure list of
re-exports, or move the declarations to their own files. An index file without
re-exports is not checked.

A local declaration exported in a list (`export { one }`) is reported like
`export const one`. A binding the barrel imported may leave it by name or as the
default export.

**Recommended:** Yes (`error`)  
**Fixable:** No
