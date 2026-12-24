import { isHashedSubplan } from '@/bench/isHashedSubplan.js'
import { isSubquery } from '@/bench/isSubquery.js'
import type { PlanNode } from '@/bench/PlanNode.js'

/**
 * True for a subquery whose reader may need only its first rows. A plan does
 * not name the kind of an InitPlan: EXISTS returns one row at most, so more
 * rows than that mean an array, which is read to the end, as a CTE and a
 * hashed subplan are. A SubPlan may also be an IN list left at the first match.
 */
export const mayStopSubqueryEarly = (
  node: PlanNode,
  child: PlanNode,
): boolean => {
  if (!isSubquery(child)) return false
  if (child['Parent Relationship'] === 'SubPlan')
    return !isHashedSubplan(node, child)
  return (
    child['Actual Rows'] <= 1 &&
    child['Subplan Name']?.startsWith('CTE ') !== true
  )
}
