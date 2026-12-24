import type { PlanNode } from '@/bench/PlanNode.js'

/** True when the node may stop reading the child before its last row: below a Limit, or the inner side of a nested loop that needs one match. */
export const stopsChildEarly = (node: PlanNode, child: PlanNode): boolean => {
  if (node['Node Type'] === 'Limit') return true
  const oneMatch =
    node['Inner Unique'] === true ||
    node['Join Type'] === 'Semi' ||
    node['Join Type'] === 'Anti'
  return (
    node['Node Type'] === 'Nested Loop' &&
    oneMatch &&
    child['Parent Relationship'] === 'Inner'
  )
}
