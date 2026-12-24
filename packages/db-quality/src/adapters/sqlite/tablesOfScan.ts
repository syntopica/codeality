import type { PlanAccess } from '@/adapters/sqlite/PlanAccess.js'
import { possibleTargets } from '@/adapters/sqlite/possibleTargets.js'
import type { ScanCandidate } from '@/adapters/sqlite/ScanCandidate.js'

/**
 * The real tables one scan of a name reads, or undefined when that cannot be
 * told. `accesses` is every read of the name in the plan and `position` the
 * scan's place in it. When the plan also uses an index under the same name,
 * the scan may well be of the CTE or the small table beside the one the index
 * belongs to, and naming either would be a guess.
 */
export const tablesOfScan = (
  candidates: ScanCandidate[],
  accesses: PlanAccess[],
  position: number,
): string[] | undefined => {
  const possible = possibleTargets(candidates, accesses, position)
  if (possible.includes('unknown')) return undefined
  const named = possible.flatMap((target) =>
    typeof target === 'object' ? [target.table] : [],
  )
  const tables = [...new Set(named)]
  const searched = accesses.includes('search')
  if (tables.length > 1 && searched) return undefined
  const bare = accesses[position] === 'scan'
  const indexed = searched || accesses.includes('index')
  const mayBeDerived = tables.length > 0 && possible.includes('derived')
  return mayBeDerived && bare && indexed ? undefined : tables
}
