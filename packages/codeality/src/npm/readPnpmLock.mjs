import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parseAllDocuments } from 'yaml'

/**
 * The importers of `pnpm-lock.yaml`: per importer path, each dependency's
 * manifest specifier and locked version (peer suffixes like `(vitest@5)`
 * dropped). pnpm 11+ writes the package-manager pin as a separate YAML
 * document in the same file, so every document's importers are merged.
 * `overrides` maps a package name to the override values the lock applied
 * to it (a selector `name@<range>` counts for `name`). Null when there is
 * no pnpm lock.
 */
export async function readPnpmLock(root) {
  let text
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    text = await readFile(resolve(root, 'pnpm-lock.yaml'), 'utf8')
  } catch {
    return null
  }
  // Keys come from a lockfile in a repository this tool does not own:
  // prototype-less maps, so `__proto__` is a key and never a prototype.
  const importers = Object.create(null)
  const overrides = Object.create(null)
  for (const document of parseAllDocuments(text)) {
    const data = document.toJS?.() ?? {}
    for (const [selector, value] of Object.entries(data?.overrides ?? {})) {
      const name = /^(@[^@/]+\/[^@]+|[^@]+)/.exec(selector)?.[1]
      if (!name) continue
      overrides[name] ??= []
      overrides[name].push(String(value))
    }
    for (const [path, importer] of Object.entries(data?.importers ?? {})) {
      for (const field of [
        'dependencies',
        'devDependencies',
        'optionalDependencies',
      ]) {
        for (const [name, entry] of Object.entries(importer?.[field] ?? {})) {
          importers[path] ??= Object.create(null)
          importers[path][name] = {
            specifier: String(entry.specifier),
            version: String(entry.version).replace(/\(.*$/, ''),
          }
        }
      }
    }
  }
  return { importers, overrides }
}
