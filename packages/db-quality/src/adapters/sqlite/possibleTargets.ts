import type { PlanAccess } from '@/adapters/sqlite/PlanAccess.js'
import type { ScanCandidate } from '@/adapters/sqlite/ScanCandidate.js'
import type { SourceTarget } from '@/adapters/sqlite/SourceTarget.js'

/**
 * What one read of a name may be of. The arms of one UNION are planned in the
 * order they are written, so when every source shown under the name is in the
 * same scope and has its own row in the plan, the place of the row tells.
 */
export const possibleTargets = (
  candidates: ScanCandidate[],
  accesses: PlanAccess[],
  position: number,
): SourceTarget[] => {
  const scopes = new Set(candidates.map(({ scope }) => scope))
  const inOrder = scopes.size === 1 && candidates.length === accesses.length
  const placed = inOrder ? candidates[position]?.target : undefined
  return placed === undefined
    ? candidates.map(({ target }) => target)
    : [placed]
}
