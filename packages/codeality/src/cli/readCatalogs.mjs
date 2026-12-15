import { readCatalog } from '../catalog/readCatalog.mjs'

/** Every bundled version catalog, keyed by name, read once per run. */
export async function readCatalogs() {
  const catalogs = {}
  for (const name of [
    'npm',
    'npm-optional',
    'python',
    'dart',
    'go',
    'swift',
    'rust',
    'migrations',
  ]) {
    catalogs[name] = await readCatalog(name)
  }
  return catalogs
}
