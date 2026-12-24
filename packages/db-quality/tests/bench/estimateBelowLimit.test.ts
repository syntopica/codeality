import { describe, expect, it } from 'vitest'

import type { PlanNode } from '@/bench/PlanNode.js'
import { summarizeExplain } from '@/bench/summarizeExplain.js'

const node = (
  type: string,
  planned: number,
  actual: number,
  extra: Partial<PlanNode> = {},
): PlanNode => ({
  'Node Type': type,
  'Plan Rows': planned,
  'Actual Rows': actual,
  'Actual Loops': 1,
  ...extra,
})
const ratioOf = (plan: PlanNode): number =>
  summarizeExplain(JSON.stringify([{ Plan: plan, 'Execution Time': 1 }]))
    .worstEstimateRatio

const scan = node('Index Scan', 1_000_000, 20)

describe('the estimate of a node that was stopped early', () => {
  it('is not judged below a Limit when fewer rows came back', () => {
    expect(ratioOf(node('Limit', 20, 20, { Plans: [scan] }))).toBe(0)
  })
  it('is judged below a Limit when more rows came back, and below a Sort', () => {
    const more = node('Index Scan', 1, 5000)
    expect(ratioOf(node('Limit', 20, 20, { Plans: [more] }))).toBeGreaterThan(
      100,
    )
    const sort = node('Sort', 20, 20, { Plans: [scan] })
    expect(ratioOf(node('Limit', 20, 20, { Plans: [sort] }))).toBeGreaterThan(
      100,
    )
  })
  it('is not judged on the inner side of a semi join, and is on the outer', () => {
    const semi = (side: string): number =>
      ratioOf(
        node('Nested Loop', 1, 1, {
          'Join Type': 'Semi',
          Plans: [{ ...scan, 'Parent Relationship': side }],
        }),
      )
    expect(semi('Inner')).toBe(0)
    expect(semi('Outer')).toBeGreaterThan(100)
  })
})
