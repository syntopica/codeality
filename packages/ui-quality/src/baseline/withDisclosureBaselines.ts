import type { Finding } from '@/model/Finding.js'
import { screenWithoutDisclosure } from '@/model/screenWithoutDisclosure.js'
import type { BaselineFile } from '@syntopica/gate-kit/BaselineFile'

/**
 * The baseline with a value for each disclosure or ticked screen it does not
 * name: the one recorded for the same viewport and scheme at rest. A button's
 * selector can carry a generated id, so the name changes while nothing on the
 * page does, and a debt accepted at rest is not new because rows are ticked.
 */
export const withDisclosureBaselines = (
  findings: Finding[],
  baseline: BaselineFile,
): BaselineFile => {
  const measurements = { ...baseline.measurements }
  for (const { fingerprint, measurements: current = [] } of findings) {
    const recorded = measurements[fingerprint] ?? []
    const added = current.flatMap(({ metric, screen }) => {
      const same = recorded.filter((record) => record.metric === metric)
      if (same.some((record) => record.context === screen)) return []
      const base = screenWithoutDisclosure(screen)
      const before = same.find((record) => record.context === base)
      return before ? [{ ...before, context: screen }] : []
    })
    if (added.length > 0) measurements[fingerprint] = [...recorded, ...added]
  }
  return { ...baseline, measurements }
}
