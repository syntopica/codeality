import { possibleGuardFingerprints } from '@/baseline/possibleGuardFingerprints.js'
import { possiblePlanFingerprints } from '@/baseline/possiblePlanFingerprints.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import { isDisabled } from '@/config/isDisabled.js'

/** The unreported entries that BDB404 and BDB406 may still own: a run without the database cannot call them resolved. */
export const unjudgedEntries = (
  resolved: string[],
  root: string,
  config: DbQualityConfig,
  planCheckSkipped: boolean,
): string[] => {
  const queries = config.sqlite?.queries
  if (!planCheckSkipped || queries === undefined) return []
  const possible = new Set([
    ...(isDisabled('BDB404', config.disable)
      ? []
      : possibleGuardFingerprints(root, queries)),
    ...(isDisabled('BDB406', config.disable)
      ? []
      : possiblePlanFingerprints(root, queries)),
  ])
  return resolved.filter((entry) => possible.has(entry))
}
