import { HASH_JOINS_KEEPING_OUTER } from '@/bench/HASH_JOINS_KEEPING_OUTER.js'
import type { PlanNode } from '@/bench/PlanNode.js'

/** True for the outer input of a hash join whose hash table came out empty: PostgreSQL stops reading it, unless the join returns unmatched outer rows. */
export const mayStopHashOuterEarly = (
  node: PlanNode,
  child: PlanNode,
): boolean =>
  node['Node Type'] === 'Hash Join' &&
  child['Parent Relationship'] === 'Outer' &&
  !HASH_JOINS_KEEPING_OUTER.has(node['Join Type'] ?? '') &&
  (node.Plans ?? []).some(
    (input) =>
      input['Parent Relationship'] === 'Inner' && input['Actual Rows'] === 0,
  )
