import type { PlanNode } from '@/bench/PlanNode.js'

/** True for a plan attached to a node for its expressions or a CTE, not as an input the node reads its rows from. */
export const isSubquery = (node: PlanNode): boolean =>
  node['Parent Relationship'] === 'InitPlan' ||
  node['Parent Relationship'] === 'SubPlan'
