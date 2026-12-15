import { join } from 'node:path'

import { ConfigError } from '@syntopica/gate-kit/ConfigError'

import { findVitestPackage } from '@/tools/findVitestPackage.js'

/**
 * The vitest entry the project itself would run, found from its root the way
 * node resolves it, so a monorepo that hoists vitest above the package is
 * measured with the same vitest.
 */
export const resolveVitestBin = (root: string): string => {
  const vitest = findVitestPackage(root)
  if (vitest === undefined)
    throw new ConfigError(
      `vitest is not installed for ${root}; pass --project <dir> for a package that has it`,
    )
  return join(vitest, 'vitest.mjs')
}
