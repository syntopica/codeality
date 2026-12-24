import { ESTIMATE_MIN_ROWS } from '@/bench/ESTIMATE_MIN_ROWS.js'
import { hasDeclaredRows } from '@/bench/hasDeclaredRows.js'
import type { PlanNode } from '@/bench/PlanNode.js'

/** How far the planner's row estimate is off, as a factor; 0 where the node proves nothing. A node cut short returned fewer rows than it holds, which says nothing about the estimate, and a function's declared rows are not a statistic. */
export const estimateRatio = (node: PlanNode, cutShort: boolean): number => {
  const plan = node['Plan Rows']
  const actual = node['Actual Rows']
  if (plan <= 0 || actual <= 0) return 0
  if (Math.max(plan, actual) < ESTIMATE_MIN_ROWS) return 0
  if (hasDeclaredRows(node)) return 0
  if (cutShort && actual < plan) return 0
  return Math.max((plan + 1) / (actual + 1), (actual + 1) / (plan + 1))
}
