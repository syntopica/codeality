import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import { resolvedScans } from '@/adapters/sqlite/resolvedScans.js'
import type { ScannedTable } from '@/adapters/sqlite/ScannedTable.js'
import { wholeTableWriteTarget } from '@/adapters/sqlite/wholeTableWriteTarget.js'

/**
 * The real tables a statement's plan scans end to end, less the one an UPDATE
 * or DELETE with no WHERE writes: touching every row of that one is the
 * operation itself. A table its subquery scans is not part of that.
 */
export const scannedTables = (
  statement: string,
  details: string[],
  names: DatabaseNames,
): ScannedTable[] => {
  const scans = resolvedScans(statement, details, names)
  const target = wholeTableWriteTarget(statement)
  const written = scans.findIndex(
    ({ name }) => target?.includes(name.toLowerCase()) === true,
  )
  return scans.flatMap(({ tables, kind, detail }, index) =>
    index === written ? [] : tables.map((table) => ({ table, kind, detail })),
  )
}
