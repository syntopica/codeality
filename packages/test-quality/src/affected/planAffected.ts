import { mappedSources } from '@/affected/mappedSources.js'
import { widenReason } from '@/affected/widenReason.js'
import type { AffectedConfig } from '@/model/AffectedConfig.js'
import type { AffectedPlan } from '@/model/AffectedPlan.js'
import type { ChangedFile } from '@/model/ChangedFile.js'
import { MODULE_EXTENSION } from '@/model/MODULE_EXTENSION.js'

/** Decides between nothing, the related tests of the changed modules, or the whole suite. */
export const planAffected = (
  changed: ChangedFile[],
  config: AffectedConfig,
  root: string,
): AffectedPlan => {
  const reason = widenReason(changed, config, root)
  if (reason !== undefined) return { kind: 'full', reason }
  const present = changed
    .filter((file) => !file.deleted)
    .map((file) => file.path)
  const modules = present.filter((path) => MODULE_EXTENSION.test(path))
  const mapped = mappedSources(present, config, root)
  const ignored = present.filter(
    (path) => !MODULE_EXTENSION.test(path) && !mapped.includes(path),
  )
  const sources = [...new Set([...modules, ...mapped])]
  return sources.length === 0
    ? { kind: 'none', ignored }
    : { kind: 'related', sources, ignored }
}
