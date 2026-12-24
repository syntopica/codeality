import type { PlanNode } from '@/bench/PlanNode.js'
import { readsInputToTheEnd } from '@/bench/readsInputToTheEnd.js'
import { stopsChildEarly } from '@/bench/stopsChildEarly.js'

/** Visits every node; `cutShort` says a node above may have stopped it before its last row. */
export const walkPlan = (
  node: PlanNode,
  visit: (node: PlanNode, cutShort: boolean) => void,
  cutShort = false,
): void => {
  visit(node, cutShort)
  const inherited = cutShort && !readsInputToTheEnd(node)
  for (const child of node.Plans ?? [])
    walkPlan(child, visit, inherited || stopsChildEarly(node, child))
}
