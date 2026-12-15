import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

/**
 * The version of `name` installed for the importer at `dir`, read from its
 * `node_modules/<name>/package.json` (pnpm links each importer's direct
 * dependencies there). Null when it is not installed.
 */
export async function readInstalledVersion(dir, name) {
  try {
    const path = resolve(dir, 'node_modules', name, 'package.json')
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return JSON.parse(await readFile(path, 'utf8')).version ?? null
  } catch {
    return null
  }
}
