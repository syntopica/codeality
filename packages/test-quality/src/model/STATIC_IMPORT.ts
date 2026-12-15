/**
 * The module of an import that loads when the file loads: `import x from`,
 * `import 'x'` and `require('x')`. Type-only imports are erased, and a
 * dynamic `import()` or a `vi.mock` factory loads only when called, so
 * neither costs a file that never uses it.
 */
export const STATIC_IMPORT =
  /(?:^|[;\s])import\b(?!\s+type\s)[^'"`;(]*['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)/gm
