import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { PACKAGE_MANIFEST } from '@/init/PACKAGE_MANIFEST.js'
import type { PackageScripts } from '@/init/PackageScripts.js'

/** The manager the `packageManager` field of package.json names, without its version. */
export const declaredManager = (root: string): string | undefined => {
  const path = join(root, PACKAGE_MANIFEST)
  if (!existsSync(path)) return undefined
  const { packageManager } = JSON.parse(
    readFileSync(path, 'utf8'),
  ) as PackageScripts
  return packageManager?.split('@')[0]
}
