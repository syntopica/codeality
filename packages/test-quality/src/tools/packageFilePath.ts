import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * A file the package ships, found by walking up from this module: the bundle
 * sits in `dist/` and the source two levels deeper in `src/tools/`.
 */
export const packageFilePath = (path: string): string => {
  let dir = dirname(fileURLToPath(import.meta.url))
  while (!existsSync(join(dir, path))) {
    const parent = dirname(dir)
    if (parent === dir) throw new Error(`package file not found: ${path}`)
    dir = parent
  }
  return join(dir, path)
}
