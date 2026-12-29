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
const below = (
  parent: Partial<PlanNode>,
  child: PlanNode,
  relationship: string,
  name?: string,
): number =>
  ratioOf(
    node('Result', 1, 1, {
      ...parent,
      Plans: [
        {
          ...child,
          'Parent Relationship': relationship,
          ...(name === undefined ? {} : { 'Subplan Name': name }),
        },
      ],
    }),
  )

const exists = node('Seq Scan', 28_493, 1)

describe('the estimate below a subquery that needs one row', () => {
  it('is not judged for EXISTS, correlated or not', () => {
    expect(below({}, exists, 'InitPlan', 'InitPlan 1 (returns $0)')).toBe(0)
    expect(below({}, exists, 'SubPlan', 'SubPlan 1')).toBe(0)
  })
  it('is judged when more rows came back than planned', () => {
    const more = node('Seq Scan', 1, 5000)
    expect(below({}, more, 'SubPlan', 'SubPlan 1')).toBeGreaterThan(100)
    expect(below({}, more, 'InitPlan', 'InitPlan 1')).toBeGreaterThan(100)
  })
  it('is judged for what is read to the end: a CTE, a hashed subplan, an array, the input of an aggregate', () => {
    expect(below({}, exists, 'InitPlan', 'CTE recent')).toBeGreaterThan(100)
    expect(
      below(
        { Filter: '(ANY (k = (hashed SubPlan 1).col1))' },
        exists,
        'SubPlan',
        'SubPlan 1',
      ),
    ).toBeGreaterThan(100)
    expect(
      below({}, node('Seq Scan', 28_493, 20), 'InitPlan', 'InitPlan 1'),
    ).toBeGreaterThan(100)
    const aggregate = node('Aggregate', 1, 1, {
      Strategy: 'Plain',
      Plans: [exists],
    })
    expect(below({}, aggregate, 'SubPlan', 'SubPlan 1')).toBeGreaterThan(100)
  })
  it('tells SubPlan 1 from a hashed SubPlan 10', () => {
    const parent = { Filter: '(hashed SubPlan 10)' }
    expect(below(parent, exists, 'SubPlan', 'SubPlan 1')).toBe(0)
  })
})

describe('the estimate below a Merge Join', () => {
  const input = node('Index Only Scan', 200_000, 21)
  const merge = (joinType: string, side: string): number =>
    below({ 'Node Type': 'Merge Join', 'Join Type': joinType }, input, side)
  it('is not judged on a side that stops when the other ends', () => {
    expect(merge('Inner', 'Outer')).toBe(0)
    expect(merge('Inner', 'Inner')).toBe(0)
    expect(merge('Left', 'Inner')).toBe(0)
    expect(merge('Right', 'Outer')).toBe(0)
  })
  it('is judged on a side the join has to return in full', () => {
    expect(merge('Left', 'Outer')).toBeGreaterThan(100)
    expect(merge('Anti', 'Outer')).toBeGreaterThan(100)
    expect(merge('Right', 'Inner')).toBeGreaterThan(100)
    expect(merge('Full', 'Outer')).toBeGreaterThan(100)
    expect(merge('Full', 'Inner')).toBeGreaterThan(100)
  })
})

describe('the estimate of the outer side of a hash join', () => {
  const join = (type: string, hashed: number): number =>
    ratioOf(
      node('Hash Join', 1, 1, {
        'Join Type': type,
        Plans: [
          node('Seq Scan', 200_000, 1, { 'Parent Relationship': 'Outer' }),
          node('Hash', 1, hashed, { 'Parent Relationship': 'Inner' }),
        ],
      }),
    )

  it('is not judged when the inner side returned no row', () => {
    expect(join('Inner', 0)).toBe(0)
    expect(join('Semi', 0)).toBe(0)
    expect(join('Right', 0)).toBe(0)
  })
  it('is judged for a join that keeps outer rows, or an inner side with rows', () => {
    for (const type of ['Left', 'Full', 'Anti'])
      expect(join(type, 0)).toBeGreaterThan(100)
    expect(join('Inner', 1)).toBeGreaterThan(100)
  })
})
