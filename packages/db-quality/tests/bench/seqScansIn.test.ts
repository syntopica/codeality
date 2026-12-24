import { describe, expect, it } from 'vitest'

import type { PlanNode } from '@/bench/PlanNode.js'
import type { SeqScanStat } from '@/bench/SeqScanStat.js'
import { summarizeExplain } from '@/bench/summarizeExplain.js'

const node = (
  type: string,
  actual: number,
  loops: number,
  extra: Partial<PlanNode> = {},
): PlanNode => ({
  'Node Type': type,
  'Plan Rows': actual,
  'Actual Rows': actual,
  'Actual Loops': loops,
  ...extra,
})
const scansOf = (plan: PlanNode): SeqScanStat[] =>
  summarizeExplain(JSON.stringify([{ Plan: plan, 'Execution Time': 1 }]))
    .seqScans
const scan = (
  rows: number,
  loops: number,
  parallelAware: boolean,
): PlanNode => ({
  ...node('Seq Scan', rows, loops, { 'Rows Removed by Filter': 100 }),
  'Relation Name': 't',
  'Parallel Aware': parallelAware,
})

describe('the rows of a sequential scan', () => {
  it('are those of one pass when a subquery scans the table again and again', () => {
    const plan = node('Index Scan', 1000, 1, { Plans: [scan(20, 1000, false)] })
    expect(scansOf(plan)).toEqual([{ relation: 't', rows: 120 }])
  })
  it('are summed over the workers of a parallel scan', () => {
    const plan = node('Gather', 9000, 1, { Plans: [scan(3000, 3, true)] })
    expect(scansOf(plan)).toEqual([{ relation: 't', rows: 9300 }])
  })
  it('are those of one pass when the whole Gather runs again', () => {
    const gather = node('Gather Merge', 9000, 10, {
      Plans: [node('Sort', 3000, 30, { Plans: [scan(3000, 30, true)] })],
    })
    const plan = node('Nested Loop', 90_000, 1, { Plans: [gather] })
    expect(scansOf(plan)).toEqual([{ relation: 't', rows: 9300 }])
  })
  it('are zero for a scan that never ran', () => {
    const plan = node('Gather', 0, 0, { Plans: [scan(0, 0, true)] })
    expect(scansOf(plan)[0]?.rows).toBe(0)
  })
})
