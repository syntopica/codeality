import { readFile } from 'node:fs/promises'

/**
 * Reads one of the version catalogs shipped in `catalog/`. The name is checked
 * against the fixed set so a caller can never turn it into a path outside it.
 */
export async function readCatalog(name) {
  const names = [
    'npm',
    'npm-optional',
    'python',
    'dart',
    'go',
    'swift',
    'rust',
    'migrations',
  ]
  if (!names.includes(name))
    throw new Error(`readCatalog: unknown catalog ${name}`)
  const url = new URL(`../../catalog/${name}.json`, import.meta.url)
  // `url` is built from one of the fixed names above.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  return JSON.parse(await readFile(url, 'utf8'))
}
