import { candidatesOfName } from '@/adapters/sqlite/candidatesOfName.js'
import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import { planAccesses } from '@/adapters/sqlite/planAccesses.js'
import type { ResolvedScan } from '@/adapters/sqlite/ResolvedScan.js'
import { scanOfPlanRow } from '@/adapters/sqlite/scanOfPlanRow.js'
import { tablesOfScan } from '@/adapters/sqlite/tablesOfScan.js'

/** Every scan of a statement's plan with the real tables it reads. */
export const resolvedScans = (
  statement: string,
  details: string[],
  names: DatabaseNames,
): ResolvedScan[] =>
  details.flatMap((detail, index) => {
    const scan = scanOfPlanRow(detail)
    if (!scan) return []
    const name = scan.name.toLowerCase()
    const tables = tablesOfScan(
      candidatesOfName(name, statement, details, names),
      planAccesses(name, details),
      planAccesses(name, details.slice(0, index)).length,
    )
    return [{ ...scan, tables: tables ?? [], unresolved: tables === undefined }]
  })
