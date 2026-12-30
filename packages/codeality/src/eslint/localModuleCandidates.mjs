/**
 * The files an import specifier of a flat config may name: the path as
 * written, then the same path with each config extension, since a
 * TypeScript config imports `./x.js` for a file that is `./x.ts`.
 */
export function localModuleCandidates(specifier) {
  const stem = specifier.replace(/\.[cm]?[jt]s$/, '')
  return [
    specifier,
    ...['.ts', '.mts', '.cts', '.js', '.mjs', '.cjs'].map(
      (extension) => `${stem}${extension}`,
    ),
  ]
}
