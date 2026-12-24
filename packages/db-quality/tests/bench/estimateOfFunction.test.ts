import { describe, expect, it } from 'vitest'

import type { PlanNode } from '@/bench/PlanNode.js'
import { summarizeExplain } from '@/bench/summarizeExplain.js'

const node = (
  type: string,
  planned: number,
  actual: number,
  ...plans: PlanNode[]
): PlanNode => ({
  'Node Type': type,
  'Plan Rows': planned,
  'Actual Rows': actual,
  'Actual Loops': 1,
  ...(plans.length === 0 ? {} : { Plans: plans }),
})
const ratioOf = (plan: PlanNode): number =>
  summarizeExplain(JSON.stringify([{ Plan: plan, 'Execution Time': 1 }]))
    .worstEstimateRatio

const rpc = node('Function Scan', 1000, 5)

describe('the row estimate a function declares', () => {
  it('is not judged on the function scan or on a set-returning select list', () => {
    expect(ratioOf(rpc)).toBe(0)
    expect(ratioOf(node('ProjectSet', 1000, 5, node('Result', 1, 1)))).toBe(0)
  })
  it('is not judged on the nodes that only read the function', () => {
    expect(ratioOf(node('Sort', 1000, 5, rpc))).toBe(0)
    expect(ratioOf(node('Limit', 1000, 5, node('Sort', 1000, 5, rpc)))).toBe(0)
  })
  it('leaves the tables and joins of the same plan judged', () => {
    const table = node('Seq Scan', 50_000, 5)
    expect(ratioOf(node('Hash Join', 5, 5, rpc, table))).toBeGreaterThan(1000)
    const small = node('Seq Scan', 10, 10)
    expect(ratioOf(node('Hash Join', 5000, 5, rpc, small))).toBeGreaterThan(100)
  })
  it('does not let a subquery decide what the node itself reads', () => {
    const subquery = { ...rpc, 'Parent Relationship': 'SubPlan' }
    expect(ratioOf(node('Seq Scan', 50_000, 5, subquery))).toBeGreaterThan(1000)
  })
})
