import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parseAllDocuments } from 'yaml'

/**
 * The importers of `pnpm-lock.yaml`: per importer path, each dependency's
 * manifest specifier and locked version (peer suffixes like `(vitest@5)`
 * dropped). pnpm 11+ writes the package-manager pin as a separate YAML
 * document in the same file, so every document's importers are merged.
 * Null when there is no pnpm lock.
 */
export async function readPnpmLock(root) {
  let text
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    text = await readFile(resolve(root, 'pnpm-lock.yaml'), 'utf8')
  } catch {
    return null
  }
  const importers = {}
  for (const document of parseAllDocuments(text)) {
    const data = document.toJS?.() ?? {}
    for (const [path, importer] of Object.entries(data?.importers ?? {})) {
      for (const field of [
        'dependencies',
        'devDependencies',
        'optionalDependencies',
      ]) {
        for (const [name, entry] of Object.entries(importer?.[field] ?? {})) {
          importers[path] ??= {}
          importers[path][name] = {
            specifier: String(entry.specifier),
            version: String(entry.version).replace(/\(.*$/, ''),
          }
        }
      }
    }
  }
  return { importers }
}
