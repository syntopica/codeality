import { isSubquery } from '@/bench/isSubquery.js'
import type { PlanNode } from '@/bench/PlanNode.js'
import { SOURCES_WITH_DECLARED_ROWS } from '@/bench/SOURCES_WITH_DECLARED_ROWS.js'

/** True when the row estimate comes from a function's declaration alone: a set-returning function, or a node such as a Sort that reads nothing else. */
export const hasDeclaredRows = (node: PlanNode): boolean => {
  if (SOURCES_WITH_DECLARED_ROWS.includes(node['Node Type'])) return true
  const inputs = (node.Plans ?? []).filter((child) => !isSubquery(child))
  return inputs.length > 0 && inputs.every(hasDeclaredRows)
}
