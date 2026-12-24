import { estimateRatio } from '@/bench/estimateRatio.js'
import type { ExplainDocument } from '@/bench/ExplainDocument.js'
import type { ExplainSummary } from '@/bench/ExplainSummary.js'
import type { SeqScanStat } from '@/bench/SeqScanStat.js'
import { walkPlan } from '@/bench/walkPlan.js'

export const summarizeExplain = (explainJson: string): ExplainSummary => {
  const scanKinds = ['Index Scan', 'Index Only Scan', 'Bitmap Heap Scan']
  const parsed: unknown = JSON.parse(explainJson)
  const first = Array.isArray(parsed) ? (parsed[0] as unknown) : undefined
  if (
    typeof first !== 'object' ||
    first === null ||
    !('Plan' in first) ||
    !('Execution Time' in first)
  )
    throw new Error('psql output is not an EXPLAIN document')
  const document = first as ExplainDocument
  const seqScans: SeqScanStat[] = []
  const indexScans: string[] = []
  let worstEstimateRatio = 0
  walkPlan(document.Plan, (node, cutShort) => {
    const relation = node['Relation Name']
    if (node['Node Type'] === 'Seq Scan' && relation)
      seqScans.push({
        relation,
        rows:
          (node['Actual Rows'] + (node['Rows Removed by Filter'] ?? 0)) *
          node['Actual Loops'],
      })
    if (relation && scanKinds.includes(node['Node Type']))
      indexScans.push(relation)
    worstEstimateRatio = Math.max(
      worstEstimateRatio,
      estimateRatio(node, cutShort),
    )
  })
  return {
    executionMs: document['Execution Time'],
    seqScans,
    indexScans,
    worstEstimateRatio,
  }
}
