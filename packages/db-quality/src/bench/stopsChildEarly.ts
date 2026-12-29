import { mayStopHashOuterEarly } from '@/bench/mayStopHashOuterEarly.js'
import { mayStopMergeInputEarly } from '@/bench/mayStopMergeInputEarly.js'
import { mayStopSubqueryEarly } from '@/bench/mayStopSubqueryEarly.js'
import type { PlanNode } from '@/bench/PlanNode.js'

/** True when the node may stop reading the child before its last row: below a Limit, a subquery that needs one row, an input of a merge join, the outer input of a hash join that matched nothing, or the inner side of a nested loop that needs one match. */
export const stopsChildEarly = (node: PlanNode, child: PlanNode): boolean => {
  if (node['Node Type'] === 'Limit') return true
  if (
    mayStopSubqueryEarly(node, child) ||
    mayStopMergeInputEarly(node, child) ||
    mayStopHashOuterEarly(node, child)
  )
    return true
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
