import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

/**
 * The vitest package node finds from `root` through `node_modules` alone.
 * NODE_PATH is left out on purpose: pnpm's bin shim points it at this
 * package's own dependencies, vitest among them, so a root without vitest
 * would otherwise be audited with that copy and a default config.
 */
export const findVitestPackage = (root: string): string | undefined => {
  for (let directory = resolve(root); ; directory = dirname(directory)) {
    const candidate = join(directory, 'node_modules', 'vitest')
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dirname(directory) === directory) return undefined
  }
}
