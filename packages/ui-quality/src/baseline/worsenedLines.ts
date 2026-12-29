import { baselineMeasurementsOf } from '@/baseline/baselineMeasurementsOf.js'
import { METRIC_TOLERANCES } from '@/baseline/METRIC_TOLERANCES.js'
import { withDisclosureBaselines } from '@/baseline/withDisclosureBaselines.js'
import type { Finding } from '@/model/Finding.js'
import type { BaselineFile } from '@syntopica/gate-kit/BaselineFile'

/**
 * One line per screen on which a finding rose past its tolerance, with the
 * accepted and the current value. A screen the baseline does not name was
 * accepted at 0, as the comparison itself reads it.
 */
export const worsenedLines = (
  finding: Finding,
  baseline: BaselineFile,
): string[] => {
  const recorded =
    withDisclosureBaselines([finding], baseline).measurements?.[
      finding.fingerprint
    ] ?? []
  return baselineMeasurementsOf(finding).flatMap(
    ({ metric, context, observed }) => {
      const tolerance = METRIC_TOLERANCES.get(metric)
      const accepted = recorded.filter((record) => record.metric === metric)
      if (tolerance === undefined || accepted.length === 0) return []
      const before =
        accepted.find((record) => record.context === context)?.observed ?? 0
      return observed - before > tolerance
        ? [
            `    worse at ${context}: ${String(before)} -> ${String(observed)} (${metric})`,
          ]
        : []
    },
  )
}
