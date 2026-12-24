import type { PlanNode } from '@/bench/PlanNode.js'

/** True when the node loads the subplan into a hash table, which reads it to the end. Only the node's own expressions say so. */
export const isHashedSubplan = (node: PlanNode, child: PlanNode): boolean =>
  JSON.stringify({ ...node, Plans: [] }).includes(
    `(hashed ${child['Subplan Name'] ?? ''})`,
  )
