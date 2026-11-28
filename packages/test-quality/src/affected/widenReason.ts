import { basename, matchesGlob, relative } from 'node:path'

import type { AffectedConfig } from '@/model/AffectedConfig.js'
import type { ChangedFile } from '@/model/ChangedFile.js'
import { MODULE_EXTENSION } from '@/model/MODULE_EXTENSION.js'
import { WIDEN_FILE_NAMES } from '@/model/WIDEN_FILE_NAMES.js'

/**
 * Why these changes need the whole suite, or undefined when related tests
 * suffice: a file every test may depend on without importing it, a configured
 * widen glob, or a deleted module whose importers the graph no longer shows.
 */
export const widenReason = (
  changed: ChangedFile[],
  config: AffectedConfig,
  root: string,
): string | undefined => {
  for (const file of changed) {
    const name = basename(file.path)
    const local = relative(root, file.path)
    if (WIDEN_FILE_NAMES.some((pattern) => matchesGlob(name, pattern))) {
      return `${local} can reach every test`
    }
    if (config.widen.some((pattern) => matchesGlob(local, pattern))) {
      return `${local} matches a widen glob`
    }
    if (file.deleted && MODULE_EXTENSION.test(name)) {
      return `${local} was deleted, so its importers are no longer traceable`
    }
  }
  return undefined
}
