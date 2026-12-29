/**
 * `deps` with every `catalog:` and `catalog:<name>` specifier replaced by the
 * range its catalog holds, and `catalogued` naming the catalog of each one
 * replaced. A specifier whose entry is missing stays as written.
 */
export function resolveCatalogSpecifiers(deps, found) {
  const resolved = { ...deps }
  const catalogued = {}
  for (const [name, specifier] of Object.entries(deps)) {
    const match = /^catalog:(.*)$/.exec(String(specifier))
    if (!match) continue
    const catalog = match[1].trim() || 'default'
    const range = found?.catalogs[catalog]?.[name]
    if (typeof range !== 'string') continue
    resolved[name] = range
    catalogued[name] = catalog
  }
  return { deps: resolved, catalogued }
}
