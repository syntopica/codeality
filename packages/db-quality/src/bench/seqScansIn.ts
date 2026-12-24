import type { PlanNode } from '@/bench/PlanNode.js'
import type { SeqScanStat } from '@/bench/SeqScanStat.js'

/**
 * Every sequential scan with the rows one pass over the relation read. Plan
 * rows are an average per loop, and a loop is either a rescan, which reads the
 * same rows again, or one worker's share of a parallel scan. Only the shares
 * add up, and the loops of the Gather say how often the whole scan ran.
 */
export const seqScansIn = (node: PlanNode, gatherLoops = 1): SeqScanStat[] => {
  const relation = node['Relation Name']
  const perLoop = node['Actual Rows'] + (node['Rows Removed by Filter'] ?? 0)
  const loops = node['Actual Loops']
  const shares =
    node['Parallel Aware'] === true ? loops / Math.max(1, gatherLoops) : 1
  const own =
    node['Node Type'] === 'Seq Scan' && relation
      ? [{ relation, rows: Math.round(perLoop * shares) }]
      : []
  const gathers = ['Gather', 'Gather Merge'].includes(node['Node Type'])
  return [
    ...own,
    ...(node.Plans ?? []).flatMap((child) =>
      seqScansIn(child, gathers ? loops : gatherLoops),
    ),
  ]
}
