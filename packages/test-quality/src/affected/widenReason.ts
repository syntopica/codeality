import { basename, matchesGlob, relative } from 'node:path'

import { governsRoot } from '@/affected/governsRoot.js'
import { matchesProjectGlob } from '@/affected/matchesProjectGlob.js'
import { removedModules } from '@/affected/removedModules.js'
import type { AffectedConfig } from '@/model/AffectedConfig.js'
import type { ChangedFile } from '@/model/ChangedFile.js'
import { WIDEN_FILE_NAMES } from '@/model/WIDEN_FILE_NAMES.js'

/**
 * Why these changes need the whole suite, or undefined when related tests
 * suffice: a file every test may depend on without importing it (inside the
 * root or above it, never a sibling package's manifest, or in `suiteWide`), a
 * configured widen glob, or a deleted module of the root whose importers the graph no
 * longer shows. A deleted test has no importers, and a sibling package's
 * deleted module is reached only through importers that changed with it.
 */
export const widenReason = (
  changed: ChangedFile[],
  config: AffectedConfig,
  root: string,
  suiteWide: ReadonlySet<string>,
): string | undefined => {
  for (const file of changed) {
    const name = basename(file.path)
    const local = relative(root, file.path)
    if (
      suiteWide.has(file.path) ||
      (governsRoot(file.path, root) &&
        WIDEN_FILE_NAMES.some((pattern) => matchesGlob(name, pattern)))
    ) {
      return `${local} can reach every test`
    }
    if (config.widen.some((pattern) => matchesProjectGlob(local, pattern))) {
      return `${local} matches a widen glob`
    }
    if (removedModules([file]).length > 0 && governsRoot(file.path, root)) {
      return `${local} was deleted, so its importers are no longer traceable`
    }
  }
  return undefined
}
