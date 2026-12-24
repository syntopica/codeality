import type { IndexStatsReport } from '@/adapters/supabase/IndexStatsReport.js'
import { isConstraintIndex } from '@/adapters/supabase/isConstraintIndex.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

export const parseIndexStats = (
  stdout: string,
  uniqueIndexes: Set<string>,
  disabled: DisableEntry[],
): Finding[] => {
  if (isDisabled('BDB601', disabled)) return []
  const { rows } = JSON.parse(stdout) as IndexStatsReport
  return rows
    .filter(
      (row) =>
        (row.unused || row.index_scans === '0') &&
        !isConstraintIndex(row.name, uniqueIndexes),
    )
    .map((row) => {
      const partial = {
        code: 'BDB601',
        severity: 'error' as const,
        path: 'supabase',
        line: 0,
        message: `index has never been scanned (${row.size})`,
        subject: row.name,
      }
      return { ...partial, fingerprint: fingerprintFinding(partial, row.name) }
    })
}
