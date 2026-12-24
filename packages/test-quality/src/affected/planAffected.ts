import { relative } from 'node:path'

import { mappedSources } from '@/affected/mappedSources.js'
import { matchesProjectGlob } from '@/affected/matchesProjectGlob.js'
import { removedModules } from '@/affected/removedModules.js'
import { widenReason } from '@/affected/widenReason.js'
import type { AffectedConfig } from '@/model/AffectedConfig.js'
import type { AffectedPlan } from '@/model/AffectedPlan.js'
import type { ChangedFile } from '@/model/ChangedFile.js'
import { MODULE_EXTENSION } from '@/model/MODULE_EXTENSION.js'

/**
 * Decides between nothing, the related tests of the changed modules, or the
 * whole suite. `suiteWide` holds the changed files every test depends on that
 * the installed Vitest does not trace.
 */
export const planAffected = (
  changed: ChangedFile[],
  config: AffectedConfig,
  root: string,
  suiteWide: ReadonlySet<string> = new Set(),
): AffectedPlan => {
  const excluded = changed.filter(({ path }) =>
    config.ignore?.some((pattern) =>
      matchesProjectGlob(relative(root, path), pattern),
    ),
  )
  const excludedPaths = new Set(excluded.map(({ path }) => path))
  const relevant = changed.filter(({ path }) => !excludedPaths.has(path))
  const reason = widenReason(relevant, config, root, suiteWide)
  if (reason !== undefined) return { kind: 'full', reason }
  const present = relevant
    .filter((file) => !file.deleted)
    .map((file) => file.path)
  const modules = present.filter((path) => MODULE_EXTENSION.test(path))
  const deleted = new Set(
    relevant.filter((file) => file.deleted).map((file) => file.path),
  )
  // A deleted fixture still reaches the tests mapped to it.
  const mapped = mappedSources(
    relevant.map((file) => file.path),
    config,
    root,
  ).filter((path) => !deleted.has(path))
  const ignored = [
    ...excludedPaths,
    ...present.filter(
      (path) => !MODULE_EXTENSION.test(path) && !mapped.includes(path),
    ),
  ]
  const gone = removedModules(relevant)
  const removed = gone.length === 0 ? {} : { removed: gone }
  const sources = [...new Set([...modules, ...mapped])]
  return sources.length === 0
    ? { kind: 'none', ignored, ...removed }
    : { kind: 'related', sources, ignored, ...removed }
}
