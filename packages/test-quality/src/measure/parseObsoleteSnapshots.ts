import { snapshotSummaryRows } from '@/measure/snapshotSummaryRows.js'
import type { ObsoleteSnapshots } from '@/model/ObsoleteSnapshots.js'
import { SNAPSHOT_COUNT_ROW } from '@/model/SNAPSHOT_COUNT_ROW.js'

/**
 * Reads what vitest's summary lists as obsolete: `N obsolete` and `N files
 * obsolete`, on whichever row of the block they stand (`1 written` or
 * `1 failed` come first), with the `file` and `snapshot name` rows under them.
 */
export const parseObsoleteSnapshots = (stdout: string): ObsoleteSnapshots => {
  const obsolete: ObsoleteSnapshots = { count: 0, files: 0, lines: [] }
  let listing = false
  for (const row of snapshotSummaryRows(stdout)) {
    const [, count, files, state] = SNAPSHOT_COUNT_ROW.exec(row) ?? []
    if (state !== undefined) {
      listing = state === 'obsolete'
      if (listing) obsolete[files ? 'files' : 'count'] += Number(count)
    } else if (listing) {
      obsolete.lines.push(row.replace(/^↳\s*/, ''))
    }
  }
  return obsolete
}
