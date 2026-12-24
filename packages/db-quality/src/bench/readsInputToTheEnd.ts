import type { PlanNode } from '@/bench/PlanNode.js'

/** A node that reads its whole input before its first row, whatever stops it from above. */
export const readsInputToTheEnd = (node: PlanNode): boolean =>
  node['Node Type'] === 'Sort' ||
  node['Node Type'] === 'Hash' ||
  (node['Node Type'] === 'Aggregate' && node.Strategy !== 'Sorted')
