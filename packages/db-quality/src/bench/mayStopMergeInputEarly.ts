import { MERGE_SIDES_READ_IN_FULL } from '@/bench/MERGE_SIDES_READ_IN_FULL.js'
import type { PlanNode } from '@/bench/PlanNode.js'

/** True for an input of a merge join that stops being read when the opposite input ends. */
export const mayStopMergeInputEarly = (
  node: PlanNode,
  child: PlanNode,
): boolean => {
  const side = child['Parent Relationship'] ?? ''
  if (node['Node Type'] !== 'Merge Join') return false
  if (side !== 'Outer' && side !== 'Inner') return false
  return !MERGE_SIDES_READ_IN_FULL[node['Join Type'] ?? '']?.includes(side)
}
